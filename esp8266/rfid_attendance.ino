#include <ESP8266WiFi.h>
#include <ESP8266HTTPClient.h>
#include <SPI.h>
#include <MFRC522.h>
#include <time.h>
#include "config.h"

#define SS_PIN D4
#define RST_PIN D3

MFRC522 rfid(SS_PIN, RST_PIN);

String uidToString(MFRC522::Uid *uid) {
  String uidString = "";
  for (byte i = 0; i < uid->size; i++) {
    if (uid->uidByte[i] < 0x10) {
      uidString += "0";
    }
    uidString += String(uid->uidByte[i], HEX);
  }
  uidString.toUpperCase();
  return uidString;
}

void connectWiFi() {
  WiFi.mode(WIFI_STA);
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
  }
}

void setupTime() {
  configTime(GMT_OFFSET_SEC, DAYLIGHT_OFFSET_SEC, NTP_SERVER);
  time_t now = time(nullptr);
  while (now < 100000) {
    delay(500);
    now = time(nullptr);
  }
}

void setup() {
  Serial.begin(115200);
  SPI.begin();
  rfid.PCD_Init();

  connectWiFi();
  setupTime();
}

void loop() {
  if (!rfid.PICC_IsNewCardPresent() || !rfid.PICC_ReadCardSerial()) {
    delay(50);
    return;
  }

  String uid = uidToString(&rfid.uid);
  rfid.PICC_HaltA();
  rfid.PCD_StopCrypto1();

  if (WiFi.status() != WL_CONNECTED) {
    connectWiFi();
  }

  time_t now = time(nullptr);
  String timestampMs = String((long)now * 1000L);

  HTTPClient http;
  WiFiClient client;
  String url = String(BACKEND_URL) + "/attendance/rfid";

  http.begin(client, url);
  http.addHeader("Content-Type", "application/json");

  String body = String("{\"rfid_uid\":\"") + uid +
                "\",\"class_id\":" + CLASS_ID +
                ",\"timestamp\":" + timestampMs + "}";

  int code = http.POST(body);
  Serial.println(code);
  Serial.println(http.getString());
  http.end();

  delay(1500);
}
