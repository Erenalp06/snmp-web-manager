package handlers

import (
	"encoding/json"
	"net/http"

	"snmp-yeniden/backend/config"
	"snmp-yeniden/backend/models"
	"snmp-yeniden/backend/services"
)

type DiscoveryRequest struct {
	IP          string `json:"ip"`
	CredentialID uint  `json:"credential_id"`
	TemplateID  *uint  `json:"template_id,omitempty"`
}

func RunDiscovery(w http.ResponseWriter, r *http.Request) {
	var req DiscoveryRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		http.Error(w, "Invalid request body", http.StatusBadRequest)
		return
	}

	var credential models.Credential
	if err := config.DB.First(&credential, req.CredentialID).Error; err != nil {
		http.Error(w, "Credential not found", http.StatusNotFound)
		return
	}

	// Use template ID from request, or from existing asset if not provided
	var templateID *uint
	var existingAsset models.Asset
	if req.TemplateID != nil {
		templateID = req.TemplateID
	} else {
		if err := config.DB.Where("ip_address = ?", req.IP).First(&existingAsset).Error; err == nil {
			templateID = existingAsset.TemplateID
		}
	}
	
	asset, err := services.DiscoverDevice(req.IP, credential, templateID)
	if err != nil {
		http.Error(w, err.Error(), http.StatusBadRequest)
		return
	}

	// Check if asset already exists (reuse existingAsset variable)
	if err := config.DB.Where("ip_address = ?", asset.IPAddress).First(&existingAsset).Error; err == nil {
		// Update existing asset - use Select to update all fields including empty ones
		existingAsset.Hostname = asset.Hostname
		existingAsset.SysDescr = asset.SysDescr
		existingAsset.SysName = asset.SysName
		existingAsset.SysObjectID = asset.SysObjectID
		existingAsset.SysUpTime = asset.SysUpTime
		existingAsset.SysContact = asset.SysContact
		existingAsset.SysLocation = asset.SysLocation
		existingAsset.CredentialID = asset.CredentialID
		existingAsset.TemplateID = asset.TemplateID
		existingAsset.TemplateData = asset.TemplateData
		
		if err := config.DB.Save(&existingAsset).Error; err != nil {
			http.Error(w, err.Error(), http.StatusInternalServerError)
			return
		}
		
		config.DB.Preload("Credential").Preload("Template").First(&existingAsset, existingAsset.ID)
		json.NewEncoder(w).Encode(existingAsset)
		return
	}

	// Create new asset
	if err := config.DB.Create(asset).Error; err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}

	config.DB.Preload("Credential").Preload("Template").First(&asset, asset.ID)
	w.WriteHeader(http.StatusCreated)
	json.NewEncoder(w).Encode(asset)
}

