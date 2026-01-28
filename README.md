# OpenSSL Web Application

A simple educational web application demonstrating core cryptographic operations using OpenSSL.

## Features

1. **Symmetric Key Encryption (AES-256-CBC)** - Encrypt/decrypt text with password
2. **RSA Key Pair Generation** - Generate 2048-bit RSA keys
3. **Public Key Encryption** - Encrypt with public key, decrypt with private key
4. **Hash Functions** - Generate SHA-256 and SHA-512 hashes
5. **Certificate Creation** - Create self-signed X.509 certificates
6. **Digital Signatures** - Sign and verify messages

## Prerequisites

- **Node.js** (v14 or higher)
- **OpenSSL** (must be installed and available in system PATH)

### Check if OpenSSL is installed:

```bash
openssl version
```

### Install OpenSSL on Windows:

1. Download from: https://slproweb.com/products/Win32OpenSSL.html
2. Install and add to system PATH

## How to Run

### Step 1: Open Terminal in Project Folder

```bash
cd "c:\Users\Ram Thokane\OneDrive\Desktop\SEM\SEM6(ram)\NIS Lab\opensslapp"
```

### Step 2: Install Dependencies

```bash
npm install
```

### Step 3: Start the Server

```bash
npm start
```

or

```bash
node server.js
```

### Step 4: Open in Browser

Open your web browser and go to:

```
http://localhost:3000
```

## Project Structure

```
opensslapp/
├── index.html      # Frontend HTML (no CSS, plain HTML only)
├── script.js       # Frontend JavaScript
├── server.js       # Node.js Express backend
├── package.json    # Node.js dependencies
├── README.md       # This file
└── files/          # Generated files (keys, certificates, etc.)
```

## Usage Guide

### 1. Symmetric Encryption

- Enter text and password
- Click "Encrypt" to encrypt
- Copy encrypted text and use same password to decrypt

### 2. RSA Key Generation

- Click "Generate RSA Key Pair"
- Keys are displayed and saved in files/ directory
- Download keys using the download buttons

### 3. Public Key Encryption

- First generate RSA keys (Section 2)
- Enter text (max ~200 characters for RSA)
- Click "Encrypt with Public Key"
- Use "Decrypt with Private Key" to decrypt

### 4. Hash Functions

- Enter text to hash
- Select algorithm (SHA-256 or SHA-512)
- Click "Generate Hash"

### 5. Certificate Creation

- Fill in all fields:
  - Country Code (2 letters, e.g., "IN")
  - State/Province
  - Organization
  - Common Name
- Click "Create Certificate"
- Download certificate using the button

### 6. Digital Signatures

- First generate RSA keys (Section 2)
- Enter message to sign
- Click "Sign Message"
- Signature is automatically copied to verify section
- Modify message to see verification fail

## OpenSSL Commands Used

| Feature              | OpenSSL Command                          |
| -------------------- | ---------------------------------------- |
| AES Encrypt          | `openssl enc -aes-256-cbc -salt -pbkdf2` |
| AES Decrypt          | `openssl enc -aes-256-cbc -d -pbkdf2`    |
| Generate Private Key | `openssl genpkey -algorithm RSA`         |
| Extract Public Key   | `openssl pkey -pubout`                   |
| RSA Encrypt          | `openssl pkeyutl -encrypt`               |
| RSA Decrypt          | `openssl pkeyutl -decrypt`               |
| SHA-256 Hash         | `openssl dgst -sha256`                   |
| SHA-512 Hash         | `openssl dgst -sha512`                   |
| Create Certificate   | `openssl req -new -x509`                 |
| Sign Message         | `openssl dgst -sha256 -sign`             |
| Verify Signature     | `openssl dgst -sha256 -verify`           |





