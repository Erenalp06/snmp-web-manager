package models

import (
	"time"

	"gorm.io/gorm"
)

type SNMPVersion string

const (
	SNMPv2c SNMPVersion = "v2c"
	SNMPv3  SNMPVersion = "v3"
)

type Credential struct {
	ID        uint           `json:"id" gorm:"primaryKey"`
	CreatedAt time.Time      `json:"created_at"`
	UpdatedAt time.Time      `json:"updated_at"`
	DeletedAt gorm.DeletedAt `json:"-" gorm:"index"`

	Name        string      `json:"name" gorm:"not null"`
	Version     SNMPVersion `json:"version" gorm:"not null"`
	Community   string      `json:"community,omitempty"` // v2c
	Username    string      `json:"username,omitempty"`  // v3
	AuthProto   string      `json:"auth_proto,omitempty"` // v3: MD5, SHA
	AuthKey     string      `json:"auth_key,omitempty"`   // v3
	PrivProto   string      `json:"priv_proto,omitempty"` // v3: DES, AES
	PrivKey     string      `json:"priv_key,omitempty"`   // v3
}

type Asset struct {
	ID        uint           `json:"id" gorm:"primaryKey"`
	CreatedAt time.Time      `json:"created_at"`
	UpdatedAt time.Time      `json:"updated_at"`
	DeletedAt gorm.DeletedAt `json:"-" gorm:"index"`

	IPAddress    string      `json:"ip_address" gorm:"not null;uniqueIndex"`
	Hostname     string      `json:"hostname"`
	SysDescr     string      `json:"sys_descr"`
	SysName      string      `json:"sys_name"`
	SysObjectID  string      `json:"sys_object_id"`
	SysUpTime    string      `json:"sys_up_time"`
	SysContact   string      `json:"sys_contact"`
	SysLocation  string      `json:"sys_location"`
	Config       string      `json:"config" gorm:"type:text"`
	TemplateData string      `json:"template_data" gorm:"type:text"` // JSON string: {"fieldName": "value", ...}
	TemplateID   *uint       `json:"template_id"`
	Template     *OIDTemplate `json:"template" gorm:"foreignKey:TemplateID"`
	CredentialID uint        `json:"credential_id" gorm:"not null"`
	Credential   Credential  `json:"credential" gorm:"foreignKey:CredentialID"`
}

type OIDAlias struct {
	ID        uint           `json:"id" gorm:"primaryKey"`
	CreatedAt time.Time      `json:"created_at"`
	UpdatedAt time.Time      `json:"updated_at"`
	DeletedAt gorm.DeletedAt `json:"-" gorm:"index"`

	AssetID   uint   `json:"asset_id" gorm:"not null"`
	Asset     Asset  `json:"asset" gorm:"foreignKey:AssetID"`
	OID       string `json:"oid" gorm:"not null"`
	Alias     string `json:"alias" gorm:"not null"`
}

type OIDMapping struct {
	ID        uint           `json:"id" gorm:"primaryKey"`
	CreatedAt time.Time      `json:"created_at"`
	UpdatedAt time.Time      `json:"updated_at"`
	DeletedAt gorm.DeletedAt `json:"-" gorm:"index"`

	AssetID    uint   `json:"asset_id" gorm:"not null"`
	Asset      Asset  `json:"asset" gorm:"foreignKey:AssetID"`
	FieldName  string `json:"field_name" gorm:"not null"` // sysDescr, sysName, etc.
	OID        string `json:"oid" gorm:"not null"`
	TemplateName string `json:"template_name"` // Cisco, Aselsan, etc.
}

type OIDTemplate struct {
	ID        uint           `json:"id" gorm:"primaryKey"`
	CreatedAt time.Time      `json:"created_at"`
	UpdatedAt time.Time      `json:"updated_at"`
	DeletedAt gorm.DeletedAt `json:"-" gorm:"index"`

	Name     string `json:"name" gorm:"not null;uniqueIndex"` // Cisco, Aselsan, etc.
	Brand    string `json:"brand"` // Brand name
	Mappings string `json:"mappings" gorm:"type:text"` // JSON string: {"sysDescr": "1.3.6.1.2.1.1.1.0", "sysName": "1.3.6.1.2.1.1.5.0", ...}
}

type QueryType string

const (
	QueryTypeGET  QueryType = "GET"
	QueryTypeWALK QueryType = "WALK"
)

type Query struct {
	ID        uint           `json:"id" gorm:"primaryKey"`
	CreatedAt time.Time      `json:"created_at"`
	UpdatedAt time.Time      `json:"updated_at"`
	DeletedAt gorm.DeletedAt `json:"-" gorm:"index"`

	AssetID    uint      `json:"asset_id" gorm:"not null"`
	Asset      Asset     `json:"asset" gorm:"foreignKey:AssetID"`
	Name       string    `json:"name" gorm:"not null"`
	OID        string    `json:"oid" gorm:"not null"`
	Type       QueryType `json:"type" gorm:"not null"`
	Result     string    `json:"result" gorm:"type:text"`
	Success    bool      `json:"success"`
	ErrorMsg   string    `json:"error_msg"`
}

