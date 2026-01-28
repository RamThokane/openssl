// OpenSSL Web Application - Frontend JavaScript
// All API calls to the Node.js backend

// Helper function to show status messages
function showStatus(message, isError = false) {
    const statusArea = document.getElementById('statusArea');
    const timestamp = new Date().toLocaleTimeString();
    const prefix = isError ? '[ERROR]' : '[INFO]';
    statusArea.value = `${timestamp} ${prefix} ${message}\n` + statusArea.value;
}

// Helper function to make API calls
async function apiCall(url, method = 'GET', data = null) {
    try {
        const options = {
            method: method,
            headers: {
                'Content-Type': 'application/json'
            }
        };
        
        if (data) {
            options.body = JSON.stringify(data);
        }
        
        const response = await fetch(url, options);
        const result = await response.json();
        
        if (!response.ok) {
            throw new Error(result.error || 'Request failed');
        }
        
        return result;
    } catch (error) {
        throw error;
    }
}

// =============================================
// 1. SYMMETRIC KEY ENCRYPTION (AES-256-CBC)
// =============================================

async function aesEncrypt() {
    const plaintext = document.getElementById('aesPlaintext').value;
    const password = document.getElementById('aesPassword').value;
    const resultArea = document.getElementById('aesResult');
    
    if (!plaintext || !password) {
        showStatus('Please enter plaintext and password', true);
        return;
    }
    
    try {
        showStatus('Encrypting with AES-256-CBC...');
        const result = await apiCall('/api/symmetric/encrypt', 'POST', { plaintext, password });
        
        resultArea.value = result.encrypted;
        document.getElementById('aesEncrypted').value = result.encrypted;
        showStatus(result.message);
    } catch (error) {
        resultArea.value = 'Error: ' + error.message;
        showStatus(error.message, true);
    }
}

async function aesDecrypt() {
    const encrypted = document.getElementById('aesEncrypted').value;
    const password = document.getElementById('aesDecryptPassword').value;
    const resultArea = document.getElementById('aesResult');
    
    if (!encrypted || !password) {
        showStatus('Please enter encrypted text and password', true);
        return;
    }
    
    try {
        showStatus('Decrypting with AES-256-CBC...');
        const result = await apiCall('/api/symmetric/decrypt', 'POST', { encrypted, password });
        
        resultArea.value = result.decrypted;
        showStatus(result.message);
    } catch (error) {
        resultArea.value = 'Error: ' + error.message;
        showStatus(error.message, true);
    }
}

// =============================================
// 2. RSA KEY PAIR GENERATION
// =============================================

async function generateKeys() {
    const privateKeyArea = document.getElementById('privateKey');
    const publicKeyArea = document.getElementById('publicKey');
    
    try {
        showStatus('Generating RSA 2048-bit key pair...');
        const result = await apiCall('/api/keys/generate', 'POST');
        
        privateKeyArea.value = result.privateKey;
        publicKeyArea.value = result.publicKey;
        showStatus(result.message);
    } catch (error) {
        privateKeyArea.value = 'Error: ' + error.message;
        publicKeyArea.value = '';
        showStatus(error.message, true);
    }
}

function downloadPrivateKey() {
    window.location.href = '/api/keys/download/private';
    showStatus('Downloading private key...');
}

function downloadPublicKey() {
    window.location.href = '/api/keys/download/public';
    showStatus('Downloading public key...');
}

// =============================================
// 3. PUBLIC KEY ENCRYPTION (RSA)
// =============================================

async function rsaEncrypt() {
    const plaintext = document.getElementById('rsaPlaintext').value;
    const resultArea = document.getElementById('rsaResult');
    
    if (!plaintext) {
        showStatus('Please enter plaintext to encrypt', true);
        return;
    }
    
    if (plaintext.length > 200) {
        showStatus('Warning: RSA can only encrypt small data. Text may be too long.', true);
    }
    
    try {
        showStatus('Encrypting with RSA public key...');
        const result = await apiCall('/api/asymmetric/encrypt', 'POST', { plaintext });
        
        resultArea.value = result.encrypted;
        document.getElementById('rsaEncrypted').value = result.encrypted;
        showStatus(result.message);
    } catch (error) {
        resultArea.value = 'Error: ' + error.message;
        showStatus(error.message, true);
    }
}

async function rsaDecrypt() {
    const encrypted = document.getElementById('rsaEncrypted').value;
    const resultArea = document.getElementById('rsaResult');
    
    if (!encrypted) {
        showStatus('Please enter encrypted text to decrypt', true);
        return;
    }
    
    try {
        showStatus('Decrypting with RSA private key...');
        const result = await apiCall('/api/asymmetric/decrypt', 'POST', { encrypted });
        
        resultArea.value = result.decrypted;
        showStatus(result.message);
    } catch (error) {
        resultArea.value = 'Error: ' + error.message;
        showStatus(error.message, true);
    }
}

// =============================================
// 4. HASH FUNCTIONS
// =============================================

async function generateHash() {
    const text = document.getElementById('hashInput').value;
    const algorithm = document.getElementById('hashAlgorithm').value;
    const resultArea = document.getElementById('hashResult');
    
    if (!text) {
        showStatus('Please enter text to hash', true);
        return;
    }
    
    try {
        showStatus(`Generating ${algorithm.toUpperCase()} hash...`);
        const result = await apiCall('/api/hash', 'POST', { text, algorithm });
        
        resultArea.value = `Algorithm: ${result.algorithm}\nHash: ${result.hash}`;
        showStatus(result.message);
    } catch (error) {
        resultArea.value = 'Error: ' + error.message;
        showStatus(error.message, true);
    }
}

// =============================================
// 5. CERTIFICATE CREATION
// =============================================

async function createCertificate() {
    const country = document.getElementById('certCountry').value;
    const state = document.getElementById('certState').value;
    const organization = document.getElementById('certOrg').value;
    const commonName = document.getElementById('certCN').value;
    const certArea = document.getElementById('certificate');
    const detailsArea = document.getElementById('certDetails');
    
    if (!country || !state || !organization || !commonName) {
        showStatus('Please fill in all certificate fields', true);
        return;
    }
    
    try {
        showStatus('Creating self-signed X.509 certificate...');
        const result = await apiCall('/api/certificate/create', 'POST', {
            country, state, organization, commonName
        });
        
        certArea.value = result.certificate;
        detailsArea.value = result.details;
        showStatus(result.message);
    } catch (error) {
        certArea.value = 'Error: ' + error.message;
        detailsArea.value = '';
        showStatus(error.message, true);
    }
}

function downloadCertificate() {
    window.location.href = '/api/certificate/download';
    showStatus('Downloading certificate...');
}

// =============================================
// 6. DIGITAL SIGNATURES
// =============================================

async function signMessage() {
    const message = document.getElementById('signMessage').value;
    const signatureArea = document.getElementById('signature');
    
    if (!message) {
        showStatus('Please enter a message to sign', true);
        return;
    }
    
    try {
        showStatus('Signing message with RSA private key...');
        const result = await apiCall('/api/signature/sign', 'POST', { message });
        
        signatureArea.value = result.signature;
        document.getElementById('verifySignature').value = result.signature;
        document.getElementById('verifyMessage').value = message;
        showStatus(result.message);
    } catch (error) {
        signatureArea.value = 'Error: ' + error.message;
        showStatus(error.message, true);
    }
}

async function verifySignature() {
    const message = document.getElementById('verifyMessage').value;
    const signature = document.getElementById('verifySignature').value;
    const resultArea = document.getElementById('verifyResult');
    
    if (!message || !signature) {
        showStatus('Please enter message and signature to verify', true);
        return;
    }
    
    try {
        showStatus('Verifying signature with RSA public key...');
        const result = await apiCall('/api/signature/verify', 'POST', { message, signature });
        
        resultArea.value = `Verification: ${result.valid ? 'SUCCESS' : 'FAILED'}\n${result.result}`;
        showStatus(result.message);
    } catch (error) {
        resultArea.value = 'Error: ' + error.message;
        showStatus(error.message, true);
    }
}

// Show welcome message on page load
window.onload = function() {
    showStatus('OpenSSL Web Application loaded. Ready to use!');
    showStatus('Make sure OpenSSL is installed on the server.');
};
