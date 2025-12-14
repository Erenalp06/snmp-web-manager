package handlers

import (
	"encoding/json"
	"net/http"
	"strconv"

	"snmp-yeniden/backend/config"
	"snmp-yeniden/backend/models"

	"github.com/gorilla/mux"
)

type UpdateConfigRequest struct {
	Config string `json:"config"`
}

func UpdateAssetConfig(w http.ResponseWriter, r *http.Request) {
	vars := mux.Vars(r)
	id, err := strconv.ParseUint(vars["id"], 10, 32)
	if err != nil {
		http.Error(w, "Invalid ID", http.StatusBadRequest)
		return
	}

	var asset models.Asset
	if err := config.DB.First(&asset, id).Error; err != nil {
		http.Error(w, "Asset not found", http.StatusNotFound)
		return
	}

	var req UpdateConfigRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		http.Error(w, "Invalid request body", http.StatusBadRequest)
		return
	}

	asset.Config = req.Config
	if err := config.DB.Save(&asset).Error; err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}

	config.DB.Preload("Credential").First(&asset, asset.ID)
	json.NewEncoder(w).Encode(asset)
}

func GetAssetConfig(w http.ResponseWriter, r *http.Request) {
	vars := mux.Vars(r)
	id, err := strconv.ParseUint(vars["id"], 10, 32)
	if err != nil {
		http.Error(w, "Invalid ID", http.StatusBadRequest)
		return
	}

	var asset models.Asset
	if err := config.DB.First(&asset, id).Error; err != nil {
		http.Error(w, "Asset not found", http.StatusNotFound)
		return
	}

	json.NewEncoder(w).Encode(map[string]string{"config": asset.Config})
}

