package services

import (
	"encoding/hex"
	"encoding/json"
	"fmt"
	"strings"
	"time"
	"unicode/utf8"

	"snmp-yeniden/backend/config"
	"snmp-yeniden/backend/models"

	"github.com/gosnmp/gosnmp"
)

// normalizeOID removes leading dot, converts iso. prefix to 1, and ensures proper format
func normalizeOID(oid string) string {
	oid = strings.TrimSpace(oid)
	// Remove leading dot if present
	if strings.HasPrefix(oid, ".") {
		oid = oid[1:]
	}
	// Convert iso. prefix to 1. (e.g., iso.3.6.1 -> 1.3.6.1)
	if strings.HasPrefix(oid, "iso.") {
		oid = "1." + oid[4:]
	}
	// Also handle iso prefix without dot
	if strings.HasPrefix(oid, "iso") && len(oid) > 3 && oid[3] != '.' {
		oid = "1." + oid[3:]
	}
	return oid
}

// sanitizeString ensures the string is valid UTF-8 for PostgreSQL
// If the string contains invalid UTF-8, it converts binary data to hex format
func sanitizeString(s string) string {
	if utf8.ValidString(s) {
		return s
	}
	// If not valid UTF-8, convert to hex format (like snmpwalk does)
	return fmt.Sprintf("HEX: %s", hex.EncodeToString([]byte(s)))
}

func DiscoverDevice(ip string, credential models.Credential, templateID *uint) (*models.Asset, error) {
	var snmpClient *gosnmp.GoSNMP

	if credential.Version == models.SNMPv2c {
		snmpClient = &gosnmp.GoSNMP{
			Target:         ip,
			Port:           161,
			Community:      credential.Community,
			Version:        gosnmp.Version2c,
			Timeout:        time.Duration(10) * time.Second,
			MaxRepetitions: 50,
		}
	} else if credential.Version == models.SNMPv3 {
		snmpClient = &gosnmp.GoSNMP{
			Target:         ip,
			Port:           161,
			Version:        gosnmp.Version3,
			Timeout:        time.Duration(10) * time.Second,
			SecurityModel:  gosnmp.UserSecurityModel,
			MaxRepetitions: 50,
		}

		usmSecurityParameters := &gosnmp.UsmSecurityParameters{
			UserName: credential.Username,
		}

		// Set auth protocol
		if credential.AuthProto == "MD5" {
			usmSecurityParameters.AuthenticationProtocol = gosnmp.MD5
		} else if credential.AuthProto == "SHA" {
			usmSecurityParameters.AuthenticationProtocol = gosnmp.SHA
		}
		usmSecurityParameters.AuthenticationPassphrase = credential.AuthKey

		// Set priv protocol
		if credential.PrivProto == "DES" {
			usmSecurityParameters.PrivacyProtocol = gosnmp.DES
		} else if credential.PrivProto == "AES" {
			usmSecurityParameters.PrivacyProtocol = gosnmp.AES
		}
		usmSecurityParameters.PrivacyPassphrase = credential.PrivKey

		snmpClient.SecurityParameters = usmSecurityParameters
	} else {
		return nil, fmt.Errorf("unsupported SNMP version: %s", credential.Version)
	}

	err := snmpClient.Connect()
	if err != nil {
		return nil, fmt.Errorf("failed to connect: %v", err)
	}
	defer snmpClient.Conn.Close()

	// Get OIDs based on template or use defaults
	var oids []string
	var fieldToOID map[string]string
	
	if templateID != nil {
		var template models.OIDTemplate
		if err := config.DB.First(&template, *templateID).Error; err == nil {
			// Parse template mappings
			if err := json.Unmarshal([]byte(template.Mappings), &fieldToOID); err == nil {
				// Build OID list from template and normalize OIDs
				oidSet := make(map[string]bool)
				normalizedFieldToOID := make(map[string]string)
				for field, oid := range fieldToOID {
					normalizedOID := normalizeOID(oid)
					normalizedFieldToOID[field] = normalizedOID
					oidSet[normalizedOID] = true
				}
				fieldToOID = normalizedFieldToOID
				for oid := range oidSet {
					oids = append(oids, oid)
				}
			}
		}
	}
	
	// Fallback to default MIB-2 if no template or template parsing failed
	if len(oids) == 0 {
		fieldToOID = map[string]string{
			"sysDescr":    "1.3.6.1.2.1.1.1.0",
			"sysObjectID": "1.3.6.1.2.1.1.2.0",
			"sysUpTime":   "1.3.6.1.2.1.1.3.0",
			"sysContact":  "1.3.6.1.2.1.1.4.0",
			"sysName":     "1.3.6.1.2.1.1.5.0",
			"sysLocation": "1.3.6.1.2.1.1.6.0",
		}
		oids = []string{
			"1.3.6.1.2.1.1.1.0", // sysDescr
			"1.3.6.1.2.1.1.2.0", // sysObjectID
			"1.3.6.1.2.1.1.3.0", // sysUpTime
			"1.3.6.1.2.1.1.4.0", // sysContact
			"1.3.6.1.2.1.1.5.0", // sysName
			"1.3.6.1.2.1.1.6.0", // sysLocation
		}
	}
	
	// Collect all variables from WALK operations
	var allVariables []gosnmp.SnmpPDU
	
	// If template is used, perform WALK for each OID
	if templateID != nil && len(oids) > 0 {
		for _, oid := range oids {
			normalizedOID := normalizeOID(oid)
			err := snmpClient.BulkWalk(normalizedOID, func(pdu gosnmp.SnmpPDU) error {
				allVariables = append(allVariables, pdu)
				return nil
			})
			if err != nil {
				// Log error but continue with other OIDs
				fmt.Printf("Warning: SNMP WALK failed for OID %s: %v\n", normalizedOID, err)
			}
		}
	} else {
		// Fallback: use GET for default MIB-2 OIDs
		result, err := snmpClient.Get(oids)
		if err != nil {
			return nil, fmt.Errorf("SNMP GET failed: %v", err)
		}
		if result != nil && len(result.Variables) > 0 {
			allVariables = result.Variables
		}
	}

	if len(allVariables) == 0 {
		return nil, fmt.Errorf("no SNMP response received")
	}

	asset := &models.Asset{
		IPAddress:   ip,
		CredentialID: credential.ID,
		TemplateID:  templateID,
	}
	
	// Create reverse mapping: OID base -> FieldName (for matching WALK results)
	oidBaseToField := make(map[string]string)
	for field, oid := range fieldToOID {
		normalizedOID := normalizeOID(oid)
		oidBaseToField[normalizedOID] = field
		// Also check if OID ends with .0 (scalar), remove it for matching
		if strings.HasSuffix(normalizedOID, ".0") {
			oidBaseToField[strings.TrimSuffix(normalizedOID, ".0")] = field
		}
	}
	
	// Store template data for all fields (including custom ones)
	// Use map[string]interface{} to support both single values and arrays
	templateData := make(map[string]interface{})

	// Helper function to extract string value from PDU (handles binary data)
	extractStringValue := func(pdu gosnmp.SnmpPDU) string {
		// Check for error types
		if pdu.Type == gosnmp.NoSuchObject || pdu.Type == gosnmp.NoSuchInstance {
			return ""
		}
		if pdu.Type == gosnmp.OctetString {
			if val, ok := pdu.Value.([]byte); ok {
				strVal := string(val)
				// Check if it's valid UTF-8, if not convert to hex
				if utf8.ValidString(strVal) {
					return strVal
				} else {
					return fmt.Sprintf("HEX: %s", hex.EncodeToString(val))
				}
			}
		}
		return fmt.Sprintf("%v", pdu.Value)
	}

	// Helper function to find field name for an OID (checks if OID starts with base OID)
	findFieldName := func(oidName string) (string, bool) {
		// First try exact match
		if fieldName, ok := oidBaseToField[oidName]; ok {
			return fieldName, true
		}
		// Then try to find if OID starts with any base OID (for WALK results)
		for baseOID, fieldName := range oidBaseToField {
			if strings.HasPrefix(oidName, baseOID+".") || oidName == baseOID {
				return fieldName, true
			}
		}
		// Fallback to default mapping
		switch oidName {
		case "1.3.6.1.2.1.1.1.0", "1.3.6.1.2.1.1.1":
			return "sysDescr", true
		case "1.3.6.1.2.1.1.2.0", "1.3.6.1.2.1.1.2":
			return "sysObjectID", true
		case "1.3.6.1.2.1.1.3.0", "1.3.6.1.2.1.1.3":
			return "sysUpTime", true
		case "1.3.6.1.2.1.1.4.0", "1.3.6.1.2.1.1.4":
			return "sysContact", true
		case "1.3.6.1.2.1.1.5.0", "1.3.6.1.2.1.1.5":
			return "sysName", true
		case "1.3.6.1.2.1.1.6.0", "1.3.6.1.2.1.1.6":
			return "sysLocation", true
		default:
			// Check if it starts with default base OIDs
			if strings.HasPrefix(oidName, "1.3.6.1.2.1.1.1.") {
				return "sysDescr", true
			} else if strings.HasPrefix(oidName, "1.3.6.1.2.1.1.2.") {
				return "sysObjectID", true
			} else if strings.HasPrefix(oidName, "1.3.6.1.2.1.1.3.") {
				return "sysUpTime", true
			} else if strings.HasPrefix(oidName, "1.3.6.1.2.1.1.4.") {
				return "sysContact", true
			} else if strings.HasPrefix(oidName, "1.3.6.1.2.1.1.5.") {
				return "sysName", true
			} else if strings.HasPrefix(oidName, "1.3.6.1.2.1.1.6.") {
				return "sysLocation", true
			}
		}
		return "", false
	}

	// First pass: collect all values grouped by field name
	fieldValues := make(map[string][]string)
	fieldOIDs := make(map[string][]string) // Store OIDs for each field
	
	for _, pdu := range allVariables {
		// Normalize OID name (remove leading dot if present)
		oidName := normalizeOID(pdu.Name)
		
		// Skip if NoSuchObject or NoSuchInstance
		if pdu.Type == gosnmp.NoSuchObject || pdu.Type == gosnmp.NoSuchInstance {
			continue
		}
		
		// Get field name from template mapping
		fieldName, ok := findFieldName(oidName)
		if !ok {
			// Skip if not in template and not a default field
			continue
		}
		
		value := extractStringValue(pdu)
		if value != "" {
			fieldValues[fieldName] = append(fieldValues[fieldName], value)
			fieldOIDs[fieldName] = append(fieldOIDs[fieldName], oidName)
		}
		
		// Set asset field based on field name (use first value for scalar fields)
		if len(fieldValues[fieldName]) == 1 {
			switch fieldName {
			case "sysDescr":
				asset.SysDescr = value
			case "sysObjectID":
				if pdu.Type == gosnmp.ObjectIdentifier {
					if val, ok := pdu.Value.(string); ok {
						asset.SysObjectID = val
					} else if val, ok := pdu.Value.([]byte); ok {
						asset.SysObjectID = string(val)
					} else {
						asset.SysObjectID = fmt.Sprintf("%v", pdu.Value)
					}
				} else {
					asset.SysObjectID = fmt.Sprintf("%v", pdu.Value)
				}
			case "sysUpTime":
				asset.SysUpTime = fmt.Sprintf("%v", pdu.Value)
			case "sysContact":
				asset.SysContact = value
			case "sysName":
				asset.SysName = value
				if asset.SysName != "" {
					asset.Hostname = asset.SysName
				}
			case "sysLocation":
				asset.SysLocation = value
			}
		}
	}
	
	// Second pass: store in templateData (single value or array based on count)
	for fieldName, values := range fieldValues {
		if len(values) == 1 {
			// Single value
			templateData[fieldName] = values[0]
		} else {
			// Multiple values - store as array with OID mapping
			result := make([]map[string]string, len(values))
			for i, value := range values {
				result[i] = map[string]string{
					"oid":   fieldOIDs[fieldName][i],
					"value": value,
				}
			}
			templateData[fieldName] = result
		}
	}
	
	// Store template data as JSON
	if len(templateData) > 0 {
		templateDataJSON, err := json.Marshal(templateData)
		if err == nil {
			asset.TemplateData = string(templateDataJSON)
		}
	}

	return asset, nil
}

func ExecuteSNMPQuery(asset models.Asset, credential models.Credential, oid string, queryType models.QueryType, assetID uint) (string, error) {
	var snmpClient *gosnmp.GoSNMP

	if credential.Version == models.SNMPv2c {
		snmpClient = &gosnmp.GoSNMP{
			Target:         asset.IPAddress,
			Port:           161,
			Community:      credential.Community,
			Version:        gosnmp.Version2c,
			Timeout:        time.Duration(30) * time.Second, // Increased for WALK operations
			MaxRepetitions: 50, // For efficient bulk operations
		}
	} else if credential.Version == models.SNMPv3 {
		snmpClient = &gosnmp.GoSNMP{
			Target:         asset.IPAddress,
			Port:           161,
			Version:        gosnmp.Version3,
			Timeout:        time.Duration(30) * time.Second, // Increased for WALK operations
			SecurityModel:  gosnmp.UserSecurityModel,
			MaxRepetitions: 50, // For efficient bulk operations
		}

		usmSecurityParameters := &gosnmp.UsmSecurityParameters{
			UserName: credential.Username,
		}

		if credential.AuthProto == "MD5" {
			usmSecurityParameters.AuthenticationProtocol = gosnmp.MD5
		} else if credential.AuthProto == "SHA" {
			usmSecurityParameters.AuthenticationProtocol = gosnmp.SHA
		}
		usmSecurityParameters.AuthenticationPassphrase = credential.AuthKey

		if credential.PrivProto == "DES" {
			usmSecurityParameters.PrivacyProtocol = gosnmp.DES
		} else if credential.PrivProto == "AES" {
			usmSecurityParameters.PrivacyProtocol = gosnmp.AES
		}
		usmSecurityParameters.PrivacyPassphrase = credential.PrivKey

		snmpClient.SecurityParameters = usmSecurityParameters
	} else {
		return "", fmt.Errorf("unsupported SNMP version: %s", credential.Version)
	}

	err := snmpClient.Connect()
	if err != nil {
		return "", fmt.Errorf("failed to connect: %v", err)
	}
	defer snmpClient.Conn.Close()

	var result strings.Builder

	// Normalize OID format
	normalizedOID := normalizeOID(oid)

	// Load OID aliases for this asset
	var aliases []models.OIDAlias
	config.DB.Where("asset_id = ?", assetID).Find(&aliases)
	aliasMap := make(map[string]string)
	for _, alias := range aliases {
		aliasMap[normalizeOID(alias.OID)] = alias.Alias
	}

	// Helper function to get alias for OID
	getAlias := func(oid string) string {
		normalized := normalizeOID(oid)
		if alias, ok := aliasMap[normalized]; ok {
			return alias
		}
		return ""
	}

	if queryType == models.QueryTypeGET {
		oids := []string{normalizedOID}
		snmpResult, err := snmpClient.Get(oids)
		if err != nil {
			return "", fmt.Errorf("SNMP GET failed: %v", err)
		}

		for _, pdu := range snmpResult.Variables {
			// Format: OID = Value
			var valueStr string
			switch pdu.Type {
			case gosnmp.OctetString:
				if val, ok := pdu.Value.([]byte); ok {
					strVal := string(val)
					// Check if it's valid UTF-8, if not convert to hex
					if utf8.ValidString(strVal) {
						valueStr = fmt.Sprintf("\"%s\"", strVal)
					} else {
						valueStr = fmt.Sprintf("HEX: %s", hex.EncodeToString(val))
					}
				} else {
					valueStr = fmt.Sprintf("%v", pdu.Value)
				}
			case gosnmp.Integer, gosnmp.Counter32, gosnmp.Gauge32, gosnmp.Counter64:
				valueStr = fmt.Sprintf("INTEGER: %v", pdu.Value)
			case gosnmp.TimeTicks:
				valueStr = fmt.Sprintf("Timeticks: (%v) %v", pdu.Value, pdu.Value)
			default:
				valueStr = fmt.Sprintf("%v", pdu.Value)
			}
			// Use alias if available, always show OID in parentheses
			displayOID := pdu.Name
			if alias := getAlias(pdu.Name); alias != "" {
				displayOID = fmt.Sprintf("%s (%s)", alias, pdu.Name)
			}
			result.WriteString(fmt.Sprintf("%s = %s\n", displayOID, valueStr))
		}
	} else if queryType == models.QueryTypeWALK {
		err := snmpClient.BulkWalk(normalizedOID, func(pdu gosnmp.SnmpPDU) error {
			// Format: OID = Value
			var valueStr string
			switch pdu.Type {
			case gosnmp.OctetString:
				if val, ok := pdu.Value.([]byte); ok {
					strVal := string(val)
					// Check if it's valid UTF-8, if not convert to hex
					if utf8.ValidString(strVal) {
						valueStr = fmt.Sprintf("\"%s\"", strVal)
					} else {
						valueStr = fmt.Sprintf("HEX: %s", hex.EncodeToString(val))
					}
				} else {
					valueStr = fmt.Sprintf("%v", pdu.Value)
				}
			case gosnmp.Integer, gosnmp.Counter32, gosnmp.Gauge32, gosnmp.Counter64:
				valueStr = fmt.Sprintf("INTEGER: %v", pdu.Value)
			case gosnmp.TimeTicks:
				valueStr = fmt.Sprintf("Timeticks: (%v) %v", pdu.Value, pdu.Value)
			default:
				valueStr = fmt.Sprintf("%v", pdu.Value)
			}
			// Use alias if available, always show OID in parentheses
			displayOID := pdu.Name
			if alias := getAlias(pdu.Name); alias != "" {
				displayOID = fmt.Sprintf("%s (%s)", alias, pdu.Name)
			}
			result.WriteString(fmt.Sprintf("%s = %s\n", displayOID, valueStr))
			return nil
		})
		if err != nil {
			return "", fmt.Errorf("SNMP WALK failed: %v", err)
		}
	}

	return result.String(), nil
}

