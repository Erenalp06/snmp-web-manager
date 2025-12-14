package handlers

import (
	"encoding/json"
	"net/http"
	"strconv"

	"snmp-yeniden/backend/config"
	"snmp-yeniden/backend/models"

	"github.com/gorilla/mux"
)

func GetCredentials(w http.ResponseWriter, r *http.Request) {
	var credentials []models.Credential
	config.DB.Find(&credentials)
	json.NewEncoder(w).Encode(credentials)
}

func GetCredential(w http.ResponseWriter, r *http.Request) {
	vars := mux.Vars(r)
	id, err := strconv.ParseUint(vars["id"], 10, 32)
	if err != nil {
		http.Error(w, "Invalid ID", http.StatusBadRequest)
		return
	}

	var credential models.Credential
	if err := config.DB.First(&credential, id).Error; err != nil {
		http.Error(w, "Credential not found", http.StatusNotFound)
		return
	}

	json.NewEncoder(w).Encode(credential)
}

func CreateCredential(w http.ResponseWriter, r *http.Request) {
	var credential models.Credential
	if err := json.NewDecoder(r.Body).Decode(&credential); err != nil {
		http.Error(w, "Invalid request body", http.StatusBadRequest)
		return
	}

	if credential.Version != models.SNMPv2c && credential.Version != models.SNMPv3 {
		http.Error(w, "Invalid SNMP version", http.StatusBadRequest)
		return
	}

	if err := config.DB.Create(&credential).Error; err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}

	w.WriteHeader(http.StatusCreated)
	json.NewEncoder(w).Encode(credential)
}

func UpdateCredential(w http.ResponseWriter, r *http.Request) {
	vars := mux.Vars(r)
	id, err := strconv.ParseUint(vars["id"], 10, 32)
	if err != nil {
		http.Error(w, "Invalid ID", http.StatusBadRequest)
		return
	}

	var credential models.Credential
	if err := config.DB.First(&credential, id).Error; err != nil {
		http.Error(w, "Credential not found", http.StatusNotFound)
		return
	}

	var updates models.Credential
	if err := json.NewDecoder(r.Body).Decode(&updates); err != nil {
		http.Error(w, "Invalid request body", http.StatusBadRequest)
		return
	}

	config.DB.Model(&credential).Updates(updates)
	json.NewEncoder(w).Encode(credential)
}

func DeleteCredential(w http.ResponseWriter, r *http.Request) {
	vars := mux.Vars(r)
	id, err := strconv.ParseUint(vars["id"], 10, 32)
	if err != nil {
		http.Error(w, "Invalid ID", http.StatusBadRequest)
		return
	}

	if err := config.DB.Delete(&models.Credential{}, id).Error; err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}

	w.WriteHeader(http.StatusNoContent)
}

