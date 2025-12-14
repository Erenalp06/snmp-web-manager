package handlers

import (
	"encoding/json"
	"net/http"
	"strconv"

	"snmp-yeniden/backend/config"
	"snmp-yeniden/backend/models"

	"github.com/gorilla/mux"
)

func GetOIDMappings(w http.ResponseWriter, r *http.Request) {
	vars := mux.Vars(r)
	assetID, err := strconv.ParseUint(vars["assetId"], 10, 32)
	if err != nil {
		http.Error(w, "Invalid asset ID", http.StatusBadRequest)
		return
	}

	var mappings []models.OIDMapping
	config.DB.Where("asset_id = ?", assetID).Preload("Asset").Find(&mappings)
	json.NewEncoder(w).Encode(mappings)
}

func CreateOIDMapping(w http.ResponseWriter, r *http.Request) {
	vars := mux.Vars(r)
	assetID, err := strconv.ParseUint(vars["assetId"], 10, 32)
	if err != nil {
		http.Error(w, "Invalid asset ID", http.StatusBadRequest)
		return
	}

	var mapping models.OIDMapping
	if err := json.NewDecoder(r.Body).Decode(&mapping); err != nil {
		http.Error(w, "Invalid request body", http.StatusBadRequest)
		return
	}

	mapping.AssetID = uint(assetID)

	// Check if mapping already exists for this field and asset
	var existing models.OIDMapping
	if err := config.DB.Where("asset_id = ? AND field_name = ?", assetID, mapping.FieldName).First(&existing).Error; err == nil {
		// Update existing
		existing.OID = mapping.OID
		existing.TemplateName = mapping.TemplateName
		if err := config.DB.Save(&existing).Error; err != nil {
			http.Error(w, err.Error(), http.StatusInternalServerError)
			return
		}
		config.DB.Preload("Asset").First(&existing, existing.ID)
		json.NewEncoder(w).Encode(existing)
		return
	}

	if err := config.DB.Create(&mapping).Error; err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}

	config.DB.Preload("Asset").First(&mapping, mapping.ID)
	w.WriteHeader(http.StatusCreated)
	json.NewEncoder(w).Encode(mapping)
}

func UpdateOIDMapping(w http.ResponseWriter, r *http.Request) {
	vars := mux.Vars(r)
	id, err := strconv.ParseUint(vars["id"], 10, 32)
	if err != nil {
		http.Error(w, "Invalid ID", http.StatusBadRequest)
		return
	}

	var mapping models.OIDMapping
	if err := config.DB.First(&mapping, id).Error; err != nil {
		http.Error(w, "Mapping not found", http.StatusNotFound)
		return
	}

	var updates models.OIDMapping
	if err := json.NewDecoder(r.Body).Decode(&updates); err != nil {
		http.Error(w, "Invalid request body", http.StatusBadRequest)
		return
	}

	mapping.OID = updates.OID
	mapping.TemplateName = updates.TemplateName
	if err := config.DB.Save(&mapping).Error; err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}

	config.DB.Preload("Asset").First(&mapping, mapping.ID)
	json.NewEncoder(w).Encode(mapping)
}

func DeleteOIDMapping(w http.ResponseWriter, r *http.Request) {
	vars := mux.Vars(r)
	id, err := strconv.ParseUint(vars["id"], 10, 32)
	if err != nil {
		http.Error(w, "Invalid ID", http.StatusBadRequest)
		return
	}

	if err := config.DB.Delete(&models.OIDMapping{}, id).Error; err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}

	w.WriteHeader(http.StatusNoContent)
}

func ApplyTemplate(w http.ResponseWriter, r *http.Request) {
	vars := mux.Vars(r)
	assetID, err := strconv.ParseUint(vars["assetId"], 10, 32)
	if err != nil {
		http.Error(w, "Invalid asset ID", http.StatusBadRequest)
		return
	}

	var req struct {
		TemplateName string `json:"template_name"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		http.Error(w, "Invalid request body", http.StatusBadRequest)
		return
	}

	var template models.OIDTemplate
	if err := config.DB.Where("name = ?", req.TemplateName).First(&template).Error; err != nil {
		http.Error(w, "Template not found", http.StatusNotFound)
		return
	}

	// Parse mappings JSON
	var mappingsMap map[string]string
	if err := json.Unmarshal([]byte(template.Mappings), &mappingsMap); err != nil {
		http.Error(w, "Invalid template mappings", http.StatusBadRequest)
		return
	}

	// Create/update mappings for asset
	for fieldName, oid := range mappingsMap {
		var mapping models.OIDMapping
		if err := config.DB.Where("asset_id = ? AND field_name = ?", assetID, fieldName).First(&mapping).Error; err == nil {
			// Update existing
			mapping.OID = oid
			mapping.TemplateName = req.TemplateName
			config.DB.Save(&mapping)
		} else {
			// Create new
			config.DB.Create(&models.OIDMapping{
				AssetID:      uint(assetID),
				FieldName:    fieldName,
				OID:          oid,
				TemplateName: req.TemplateName,
			})
		}
	}

	var mappings []models.OIDMapping
	config.DB.Where("asset_id = ?", assetID).Preload("Asset").Find(&mappings)
	json.NewEncoder(w).Encode(mappings)
}

