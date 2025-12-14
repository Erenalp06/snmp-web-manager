package handlers

import (
	"encoding/json"
	"net/http"
	"strconv"

	"snmp-yeniden/backend/config"
	"snmp-yeniden/backend/models"

	"github.com/gorilla/mux"
)

func GetTemplates(w http.ResponseWriter, r *http.Request) {
	var templates []models.OIDTemplate
	config.DB.Find(&templates)
	json.NewEncoder(w).Encode(templates)
}

func GetTemplate(w http.ResponseWriter, r *http.Request) {
	vars := mux.Vars(r)
	id, err := strconv.ParseUint(vars["id"], 10, 32)
	if err != nil {
		http.Error(w, "Invalid ID", http.StatusBadRequest)
		return
	}

	var template models.OIDTemplate
	if err := config.DB.First(&template, id).Error; err != nil {
		http.Error(w, "Template not found", http.StatusNotFound)
		return
	}

	json.NewEncoder(w).Encode(template)
}

func CreateTemplate(w http.ResponseWriter, r *http.Request) {
	var template models.OIDTemplate
	if err := json.NewDecoder(r.Body).Decode(&template); err != nil {
		http.Error(w, "Invalid request body", http.StatusBadRequest)
		return
	}

	// Validate mappings JSON
	var testMap map[string]string
	if err := json.Unmarshal([]byte(template.Mappings), &testMap); err != nil {
		http.Error(w, "Invalid mappings JSON format", http.StatusBadRequest)
		return
	}

	if err := config.DB.Create(&template).Error; err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}

	w.WriteHeader(http.StatusCreated)
	json.NewEncoder(w).Encode(template)
}

func UpdateTemplate(w http.ResponseWriter, r *http.Request) {
	vars := mux.Vars(r)
	id, err := strconv.ParseUint(vars["id"], 10, 32)
	if err != nil {
		http.Error(w, "Invalid ID", http.StatusBadRequest)
		return
	}

	var template models.OIDTemplate
	if err := config.DB.First(&template, id).Error; err != nil {
		http.Error(w, "Template not found", http.StatusNotFound)
		return
	}

	var updates models.OIDTemplate
	if err := json.NewDecoder(r.Body).Decode(&updates); err != nil {
		http.Error(w, "Invalid request body", http.StatusBadRequest)
		return
	}

	template.Name = updates.Name
	template.Brand = updates.Brand
	template.Mappings = updates.Mappings
	
	// Validate mappings JSON
	var testMap map[string]string
	if err := json.Unmarshal([]byte(template.Mappings), &testMap); err != nil {
		http.Error(w, "Invalid mappings JSON format", http.StatusBadRequest)
		return
	}
	
	if err := config.DB.Save(&template).Error; err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}

	json.NewEncoder(w).Encode(template)
}

func DeleteTemplate(w http.ResponseWriter, r *http.Request) {
	vars := mux.Vars(r)
	id, err := strconv.ParseUint(vars["id"], 10, 32)
	if err != nil {
		http.Error(w, "Invalid ID", http.StatusBadRequest)
		return
	}

	if err := config.DB.Delete(&models.OIDTemplate{}, id).Error; err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}

	w.WriteHeader(http.StatusNoContent)
}

