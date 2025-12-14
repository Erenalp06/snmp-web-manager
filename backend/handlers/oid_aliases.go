package handlers

import (
	"encoding/json"
	"net/http"
	"strconv"

	"snmp-yeniden/backend/config"
	"snmp-yeniden/backend/models"

	"github.com/gorilla/mux"
)

func GetOIDAliases(w http.ResponseWriter, r *http.Request) {
	vars := mux.Vars(r)
	assetID, err := strconv.ParseUint(vars["assetId"], 10, 32)
	if err != nil {
		http.Error(w, "Invalid asset ID", http.StatusBadRequest)
		return
	}

	var aliases []models.OIDAlias
	config.DB.Where("asset_id = ?", assetID).Preload("Asset").Find(&aliases)
	json.NewEncoder(w).Encode(aliases)
}

func CreateOIDAlias(w http.ResponseWriter, r *http.Request) {
	vars := mux.Vars(r)
	assetID, err := strconv.ParseUint(vars["assetId"], 10, 32)
	if err != nil {
		http.Error(w, "Invalid asset ID", http.StatusBadRequest)
		return
	}

	var alias models.OIDAlias
	if err := json.NewDecoder(r.Body).Decode(&alias); err != nil {
		http.Error(w, "Invalid request body", http.StatusBadRequest)
		return
	}

	alias.AssetID = uint(assetID)

	// Check if alias already exists for this OID and asset
	var existing models.OIDAlias
	if err := config.DB.Where("asset_id = ? AND oid = ?", assetID, alias.OID).First(&existing).Error; err == nil {
		// Update existing
		existing.Alias = alias.Alias
		if err := config.DB.Save(&existing).Error; err != nil {
			http.Error(w, err.Error(), http.StatusInternalServerError)
			return
		}
		config.DB.Preload("Asset").First(&existing, existing.ID)
		json.NewEncoder(w).Encode(existing)
		return
	}

	if err := config.DB.Create(&alias).Error; err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}

	config.DB.Preload("Asset").First(&alias, alias.ID)
	w.WriteHeader(http.StatusCreated)
	json.NewEncoder(w).Encode(alias)
}

func UpdateOIDAlias(w http.ResponseWriter, r *http.Request) {
	vars := mux.Vars(r)
	id, err := strconv.ParseUint(vars["id"], 10, 32)
	if err != nil {
		http.Error(w, "Invalid ID", http.StatusBadRequest)
		return
	}

	var alias models.OIDAlias
	if err := config.DB.First(&alias, id).Error; err != nil {
		http.Error(w, "Alias not found", http.StatusNotFound)
		return
	}

	var updates models.OIDAlias
	if err := json.NewDecoder(r.Body).Decode(&updates); err != nil {
		http.Error(w, "Invalid request body", http.StatusBadRequest)
		return
	}

	alias.Alias = updates.Alias
	if err := config.DB.Save(&alias).Error; err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}

	config.DB.Preload("Asset").First(&alias, alias.ID)
	json.NewEncoder(w).Encode(alias)
}

func DeleteOIDAlias(w http.ResponseWriter, r *http.Request) {
	vars := mux.Vars(r)
	id, err := strconv.ParseUint(vars["id"], 10, 32)
	if err != nil {
		http.Error(w, "Invalid ID", http.StatusBadRequest)
		return
	}

	if err := config.DB.Delete(&models.OIDAlias{}, id).Error; err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}

	w.WriteHeader(http.StatusNoContent)
}

