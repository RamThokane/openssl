const express = require('express');
const { execFile, exec } = require('child_process');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = 3000;

// OpenSSL path - use Git's bundled OpenSSL on Windows
const OPENSSL_PATH = 'C:\\Program Files\\Git\\usr\\bin\\openssl.exe';

// Middleware
app.use(express.json());
app.use(express.static(__dirname));

// Create files directory if it doesn't exist
const filesDir = path.join(__dirname, 'files');
if (!fs.existsSync(filesDir)) {
    fs.mkdirSync(filesDir);
}

// Helper function to sanitize input (prevent command injection)
function sanitizeInput(input) {
    if (typeof input !== 'string') return '';
    // Remove dangerous characters
    return input.replace(/[;&|`$(){}[\]<>\\'"!#%^*?~]/g, '');
}

// Helper function to validate alphanumeric input
function isAlphanumeric(str) {
    return /^[a-zA-Z0-9\s\-_.]+$/.test(str);
}

// Helper function to execute OpenSSL commands using execFile (handles paths with spaces)
function runOpenSSL(command) {
    // Parse the command to extract arguments
    const args = command.replace(/^openssl\s+/, '').match(/(?:[^\s"]+|"[^"]*")+/g) || [];
    // Remove quotes from arguments
    const cleanArgs = args.map(arg => arg.replace(/^"|"$/g, ''));
    
    return new Promise((resolve, reject) => {
        execFile(OPENSSL_PATH, cleanArgs, { maxBuffer: 1024 * 1024 }, (error, stdout, stderr) => {
            if (error) {
                reject(stderr || error.message);
            } else {
                resolve(stdout || stderr || 'Command executed successfully');
            }
        });
    });
}

// =============================================
// 1. SYMMETRIC KEY ENCRYPTION (AES-256-CBC)
// =============================================

// Encrypt text using AES-256-CBC
app.post('/api/symmetric/encrypt', async (req, res) => {
    try {
        const { plaintext, password } = req.body;
        
        if (!plaintext || !password) {
            return res.status(400).json({ error: 'Plaintext and password are required' });
        }

        const sanitizedPassword = sanitizeInput(password);
        if (!sanitizedPassword) {
            return res.status(400).json({ error: 'Invalid password characters' });
        }

        const inputFile = path.join(filesDir, 'aes_input.txt');
        const outputFile = path.join(filesDir, 'aes_encrypted.enc');

        // Write plaintext to file
        fs.writeFileSync(inputFile, plaintext);

        // Encrypt using OpenSSL
        const command = `openssl enc -aes-256-cbc -salt -pbkdf2 -in "${inputFile}" -out "${outputFile}" -pass pass:${sanitizedPassword}`;
        await runOpenSSL(command);

        // Read encrypted content as base64
        const encrypted = fs.readFileSync(outputFile, 'base64');
        
        res.json({ 
            success: true, 
            encrypted: encrypted,
            message: 'Text encrypted successfully using AES-256-CBC'
        });
    } catch (error) {
        res.status(500).json({ error: error.toString() });
    }
});

// Decrypt text using AES-256-CBC
app.post('/api/symmetric/decrypt', async (req, res) => {
    try {
        const { encrypted, password } = req.body;
        
        if (!encrypted || !password) {
            return res.status(400).json({ error: 'Encrypted text and password are required' });
        }

        const sanitizedPassword = sanitizeInput(password);
        if (!sanitizedPassword) {
            return res.status(400).json({ error: 'Invalid password characters' });
        }

        const inputFile = path.join(filesDir, 'aes_encrypted.enc');
        const outputFile = path.join(filesDir, 'aes_decrypted.txt');

        // Write encrypted content from base64
        fs.writeFileSync(inputFile, Buffer.from(encrypted, 'base64'));

        // Decrypt using OpenSSL
        const command = `openssl enc -aes-256-cbc -d -pbkdf2 -in "${inputFile}" -out "${outputFile}" -pass pass:${sanitizedPassword}`;
        await runOpenSSL(command);

        // Read decrypted content
        const decrypted = fs.readFileSync(outputFile, 'utf8');
        
        res.json({ 
            success: true, 
            decrypted: decrypted,
            message: 'Text decrypted successfully'
        });
    } catch (error) {
        res.status(500).json({ error: 'Decryption failed. Wrong password or corrupted data.' });
    }
});

// =============================================
// 2. RSA KEY PAIR GENERATION
// =============================================

app.post('/api/keys/generate', async (req, res) => {
    try {
        const privateKeyFile = path.join(filesDir, 'private_key.pem');
        const publicKeyFile = path.join(filesDir, 'public_key.pem');

        // Generate private key
        const genPrivateCmd = `openssl genpkey -algorithm RSA -out "${privateKeyFile}" -pkeyopt rsa_keygen_bits:2048`;
        await runOpenSSL(genPrivateCmd);

        // Extract public key
        const genPublicCmd = `openssl pkey -in "${privateKeyFile}" -pubout -out "${publicKeyFile}"`;
        await runOpenSSL(genPublicCmd);

        // Read the keys
        const privateKey = fs.readFileSync(privateKeyFile, 'utf8');
        const publicKey = fs.readFileSync(publicKeyFile, 'utf8');

        res.json({
            success: true,
            privateKey: privateKey,
            publicKey: publicKey,
            message: 'RSA 2048-bit key pair generated successfully'
        });
    } catch (error) {
        res.status(500).json({ error: error.toString() });
    }
});

// Download private key
app.get('/api/keys/download/private', (req, res) => {
    const file = path.join(filesDir, 'private_key.pem');
    if (fs.existsSync(file)) {
        res.download(file);
    } else {
        res.status(404).json({ error: 'Private key not found. Generate keys first.' });
    }
});

// Download public key
app.get('/api/keys/download/public', (req, res) => {
    const file = path.join(filesDir, 'public_key.pem');
    if (fs.existsSync(file)) {
        res.download(file);
    } else {
        res.status(404).json({ error: 'Public key not found. Generate keys first.' });
    }
});

// =============================================
// 3. PUBLIC KEY ENCRYPTION (RSA)
// =============================================

// Encrypt with public key
app.post('/api/asymmetric/encrypt', async (req, res) => {
    try {
        const { plaintext } = req.body;
        
        if (!plaintext) {
            return res.status(400).json({ error: 'Plaintext is required' });
        }

        const publicKeyFile = path.join(filesDir, 'public_key.pem');
        if (!fs.existsSync(publicKeyFile)) {
            return res.status(400).json({ error: 'Public key not found. Generate keys first.' });
        }

        const inputFile = path.join(filesDir, 'rsa_input.txt');
        const outputFile = path.join(filesDir, 'rsa_encrypted.bin');

        // Write plaintext to file
        fs.writeFileSync(inputFile, plaintext);

        // Encrypt using public key
        const command = `openssl pkeyutl -encrypt -pubin -inkey "${publicKeyFile}" -in "${inputFile}" -out "${outputFile}"`;
        await runOpenSSL(command);

        // Read encrypted content as base64
        const encrypted = fs.readFileSync(outputFile, 'base64');
        
        res.json({ 
            success: true, 
            encrypted: encrypted,
            message: 'Text encrypted successfully using RSA public key'
        });
    } catch (error) {
        res.status(500).json({ error: error.toString() });
    }
});

// Decrypt with private key
app.post('/api/asymmetric/decrypt', async (req, res) => {
    try {
        const { encrypted } = req.body;
        
        if (!encrypted) {
            return res.status(400).json({ error: 'Encrypted text is required' });
        }

        const privateKeyFile = path.join(filesDir, 'private_key.pem');
        if (!fs.existsSync(privateKeyFile)) {
            return res.status(400).json({ error: 'Private key not found. Generate keys first.' });
        }

        const inputFile = path.join(filesDir, 'rsa_encrypted.bin');
        const outputFile = path.join(filesDir, 'rsa_decrypted.txt');

        // Write encrypted content from base64
        fs.writeFileSync(inputFile, Buffer.from(encrypted, 'base64'));

        // Decrypt using private key
        const command = `openssl pkeyutl -decrypt -inkey "${privateKeyFile}" -in "${inputFile}" -out "${outputFile}"`;
        await runOpenSSL(command);

        // Read decrypted content
        const decrypted = fs.readFileSync(outputFile, 'utf8');
        
        res.json({ 
            success: true, 
            decrypted: decrypted,
            message: 'Text decrypted successfully using RSA private key'
        });
    } catch (error) {
        res.status(500).json({ error: 'Decryption failed. ' + error.toString() });
    }
});

// =============================================
// 4. HASH FUNCTIONS
// =============================================

app.post('/api/hash', async (req, res) => {
    try {
        const { text, algorithm } = req.body;
        
        if (!text) {
            return res.status(400).json({ error: 'Text is required' });
        }

        const validAlgorithms = ['sha256', 'sha512'];
        const algo = validAlgorithms.includes(algorithm) ? algorithm : 'sha256';

        const inputFile = path.join(filesDir, 'hash_input.txt');
        fs.writeFileSync(inputFile, text);

        // Generate hash
        const command = `openssl dgst -${algo} "${inputFile}"`;
        const output = await runOpenSSL(command);

        // Parse the hash from output
        const hash = output.split('= ')[1]?.trim() || output.trim();

        res.json({
            success: true,
            algorithm: algo.toUpperCase(),
            hash: hash,
            message: `${algo.toUpperCase()} hash generated successfully`
        });
    } catch (error) {
        res.status(500).json({ error: error.toString() });
    }
});

// =============================================
// 5. CERTIFICATE CREATION
// =============================================

app.post('/api/certificate/create', async (req, res) => {
    try {
        const { country, state, organization, commonName } = req.body;

        // Validate inputs
        if (!country || !state || !organization || !commonName) {
            return res.status(400).json({ error: 'All fields are required' });
        }

        // Sanitize inputs
        const sanitizedCountry = sanitizeInput(country).substring(0, 2).toUpperCase();
        const sanitizedState = sanitizeInput(state);
        const sanitizedOrg = sanitizeInput(organization);
        const sanitizedCN = sanitizeInput(commonName);

        if (!sanitizedCountry || !sanitizedState || !sanitizedOrg || !sanitizedCN) {
            return res.status(400).json({ error: 'Invalid characters in input' });
        }

        const privateKeyFile = path.join(filesDir, 'cert_private_key.pem');
        const certFile = path.join(filesDir, 'certificate.pem');

        // Generate private key for certificate
        const genKeyCmd = `openssl genpkey -algorithm RSA -out "${privateKeyFile}" -pkeyopt rsa_keygen_bits:2048`;
        await runOpenSSL(genKeyCmd);

        // Create self-signed certificate
        const subject = `/C=${sanitizedCountry}/ST=${sanitizedState}/O=${sanitizedOrg}/CN=${sanitizedCN}`;
        const certCmd = `openssl req -new -x509 -key "${privateKeyFile}" -out "${certFile}" -days 365 -subj "${subject}"`;
        await runOpenSSL(certCmd);

        // Read certificate
        const certificate = fs.readFileSync(certFile, 'utf8');

        // Get certificate details
        const detailsCmd = `openssl x509 -in "${certFile}" -text -noout`;
        const details = await runOpenSSL(detailsCmd);

        res.json({
            success: true,
            certificate: certificate,
            details: details,
            message: 'Self-signed X.509 certificate created successfully'
        });
    } catch (error) {
        res.status(500).json({ error: error.toString() });
    }
});

// Download certificate
app.get('/api/certificate/download', (req, res) => {
    const file = path.join(filesDir, 'certificate.pem');
    if (fs.existsSync(file)) {
        res.download(file);
    } else {
        res.status(404).json({ error: 'Certificate not found. Create one first.' });
    }
});

// =============================================
// 6. DIGITAL SIGNATURES
// =============================================

// Sign a message
app.post('/api/signature/sign', async (req, res) => {
    try {
        const { message } = req.body;
        
        if (!message) {
            return res.status(400).json({ error: 'Message is required' });
        }

        const privateKeyFile = path.join(filesDir, 'private_key.pem');
        if (!fs.existsSync(privateKeyFile)) {
            return res.status(400).json({ error: 'Private key not found. Generate keys first.' });
        }

        const messageFile = path.join(filesDir, 'message.txt');
        const signatureFile = path.join(filesDir, 'signature.bin');

        // Write message to file
        fs.writeFileSync(messageFile, message);

        // Sign the message
        const command = `openssl dgst -sha256 -sign "${privateKeyFile}" -out "${signatureFile}" "${messageFile}"`;
        await runOpenSSL(command);

        // Read signature as base64
        const signature = fs.readFileSync(signatureFile, 'base64');

        res.json({
            success: true,
            signature: signature,
            message: 'Message signed successfully using RSA private key'
        });
    } catch (error) {
        res.status(500).json({ error: error.toString() });
    }
});

// Verify a signature
app.post('/api/signature/verify', async (req, res) => {
    try {
        const { message, signature } = req.body;
        
        if (!message || !signature) {
            return res.status(400).json({ error: 'Message and signature are required' });
        }

        const publicKeyFile = path.join(filesDir, 'public_key.pem');
        if (!fs.existsSync(publicKeyFile)) {
            return res.status(400).json({ error: 'Public key not found. Generate keys first.' });
        }

        const messageFile = path.join(filesDir, 'verify_message.txt');
        const signatureFile = path.join(filesDir, 'verify_signature.bin');

        // Write message and signature to files
        fs.writeFileSync(messageFile, message);
        fs.writeFileSync(signatureFile, Buffer.from(signature, 'base64'));

        // Verify the signature
        const command = `openssl dgst -sha256 -verify "${publicKeyFile}" -signature "${signatureFile}" "${messageFile}"`;
        const output = await runOpenSSL(command);

        const isValid = output.includes('Verified OK');

        res.json({
            success: true,
            valid: isValid,
            result: output.trim(),
            message: isValid ? 'Signature is VALID' : 'Signature is INVALID'
        });
    } catch (error) {
        res.status(500).json({ 
            success: true,
            valid: false,
            result: 'Verification Failed',
            message: 'Signature verification failed'
        });
    }
});

// =============================================
// START SERVER
// =============================================

app.listen(PORT, () => {
    console.log('========================================');
    console.log('   OpenSSL Web Application Started');
    console.log('========================================');
    console.log(`Server running at: http://localhost:${PORT}`);
    console.log(`Files directory: ${filesDir}`);
    console.log('========================================');
});
