package config

import (
	"fmt"
	"log"
	"os"

	"snmp-yeniden/backend/models"

	"gorm.io/driver/postgres"
	"gorm.io/gorm"
)

var DB *gorm.DB

func InitDB() {
	host := getEnv("DB_HOST", "localhost")
	user := getEnv("DB_USER", "postgres")
	password := getEnv("DB_PASSWORD", "postgres")
	dbname := getEnv("DB_NAME", "snmp_yeniden")
	port := getEnv("DB_PORT", "5432")

	dsn := fmt.Sprintf("host=%s user=%s password=%s dbname=%s port=%s sslmode=disable TimeZone=UTC",
		host, user, password, dbname, port)

	var err error
	DB, err = gorm.Open(postgres.Open(dsn), &gorm.Config{})
	if err != nil {
		log.Fatal("Failed to connect to database:", err)
	}

	// Auto-migrate
	err = DB.AutoMigrate(&models.Credential{}, &models.Asset{}, &models.Query{}, &models.OIDAlias{}, &models.OIDMapping{}, &models.OIDTemplate{})
	if err != nil {
		log.Fatal("Failed to migrate database:", err)
	}

	// Create default templates if they don't exist
	createDefaultTemplates()

	log.Println("Database connected and migrated successfully")
}

func getEnv(key, defaultValue string) string {
	if value := os.Getenv(key); value != "" {
		return value
	}
	return defaultValue
}

func createDefaultTemplates() {
	// Default Cisco template (standard MIB-2)
	ciscoMappings := `{"sysDescr":"1.3.6.1.2.1.1.1.0","sysObjectID":"1.3.6.1.2.1.1.2.0","sysUpTime":"1.3.6.1.2.1.1.3.0","sysContact":"1.3.6.1.2.1.1.4.0","sysName":"1.3.6.1.2.1.1.5.0","sysLocation":"1.3.6.1.2.1.1.6.0"}`
	
	var ciscoTemplate models.OIDTemplate
	if err := DB.Where("name = ?", "Cisco Standard").First(&ciscoTemplate).Error; err != nil {
		DB.Create(&models.OIDTemplate{
			Name:     "Cisco Standard",
			Brand:    "Cisco",
			Mappings: ciscoMappings,
		})
	}

	// Default Aselsan template (placeholder - user can customize)
	aselsanMappings := `{"sysDescr":"1.3.6.1.2.1.1.1.0","sysObjectID":"1.3.6.1.2.1.1.2.0","sysUpTime":"1.3.6.1.2.1.1.3.0","sysContact":"1.3.6.1.2.1.1.4.0","sysName":"1.3.6.1.2.1.1.5.0","sysLocation":"1.3.6.1.2.1.1.6.0"}`
	
	var aselsanTemplate models.OIDTemplate
	if err := DB.Where("name = ?", "Aselsan Standard").First(&aselsanTemplate).Error; err != nil {
		DB.Create(&models.OIDTemplate{
			Name:     "Aselsan Standard",
			Brand:    "Aselsan",
			Mappings: aselsanMappings,
		})
	}
}

