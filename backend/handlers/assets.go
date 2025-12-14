package handlers

import (
	"encoding/json"
	"net/http"
	"strconv"

	"snmp-yeniden/backend/config"
	"snmp-yeniden/backend/models"

	"github.com/gorilla/mux"
)

func GetAssets(w http.ResponseWriter, r *http.Request) {
	var assets []models.Asset
	config.DB.Preload("Credential").Preload("Template").Find(&assets)
	json.NewEncoder(w).Encode(assets)
}

func GetAsset(w http.ResponseWriter, r *http.Request) {
	vars := mux.Vars(r)
	id, err := strconv.ParseUint(vars["id"], 10, 32)
	if err != nil {
		http.Error(w, "Invalid ID", http.StatusBadRequest)
		return
	}

	var asset models.Asset
	if err := config.DB.Preload("Credential").Preload("Template").First(&asset, id).Error; err != nil {
		http.Error(w, "Asset not found", http.StatusNotFound)
		return
	}

	json.NewEncoder(w).Encode(asset)
}

func UpdateAssetTemplate(w http.ResponseWriter, r *http.Request) {
	vars := mux.Vars(r)
	id, err := strconv.ParseUint(vars["id"], 10, 32)
	if err != nil {
		http.Error(w, "Invalid ID", http.StatusBadRequest)
		return
	}

	var req struct {
		TemplateID *uint `json:"template_id"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		http.Error(w, "Invalid request body", http.StatusBadRequest)
		return
	}

	var asset models.Asset
	if err := config.DB.First(&asset, id).Error; err != nil {
		http.Error(w, "Asset not found", http.StatusNotFound)
		return
	}

	asset.TemplateID = req.TemplateID
	if err := config.DB.Save(&asset).Error; err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}

	config.DB.Preload("Credential").Preload("Template").First(&asset, asset.ID)
	json.NewEncoder(w).Encode(asset)
}

func DeleteAsset(w http.ResponseWriter, r *http.Request) {
	vars := mux.Vars(r)
	id, err := strconv.ParseUint(vars["id"], 10, 32)
	if err != nil {
		http.Error(w, "Invalid ID", http.StatusBadRequest)
		return
	}

	if err := config.DB.Delete(&models.Asset{}, id).Error; err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}

	w.WriteHeader(http.StatusNoContent)
}

