const {
    Connection,
    Keypair,
    PublicKey,
    Transaction,
    sendAndConfirmTransaction,
    clusterApiUrl,
} = require('@solana/web3.js');

const {
    createMint,
    getOrCreateAssociatedTokenAccount,
    mintTo,
    TOKEN_PROGRAM_ID,
} = require('@solana/spl-token');

const fs = require('fs');
require('dotenv').config();

async function createGameToken() {
    console.log('🚀 Creating GAME Token on Solana Devnet...\n');

    // Connect to devnet
    const connection = new Connection(clusterApiUrl('devnet'), 'confirmed');
    
    // Try to load existing wallet or create new one
    let mintAuthority;
    try {
        if (fs.existsSync('saved-wallet.json')) {
            const walletData = JSON.parse(fs.readFileSync('saved-wallet.json'));
            mintAuthority = Keypair.fromSecretKey(new Uint8Array(walletData.secretKey));
            console.log('📁 Using existing wallet:', mintAuthority.publicKey.toBase58());
        } else {
            throw new Error('No saved wallet found');
        }
    } catch (error) {
        mintAuthority = Keypair.generate();
        const walletData = {
            publicKey: mintAuthority.publicKey.toBase58(),
            secretKey: Array.from(mintAuthority.secretKey)
        };
        fs.writeFileSync('saved-wallet.json', JSON.stringify(walletData, null, 2));
        console.log('🆕 Generated new wallet:', mintAuthority.publicKey.toBase58());
        
        console.log('💰 Requesting devnet SOL for mint authority...');
        
        // Request airdrop for new wallet
        try {
            const airdropSignature = await connection.requestAirdrop(
                mintAuthority.publicKey,
                2_000_000_000 // 2 SOL
            );
            
            await connection.confirmTransaction(airdropSignature);
            console.log('✅ Airdrop confirmed!');
        } catch (airdropError) {
            console.log('⚠️  Airdrop failed, continuing anyway...');
        }
    }

    // Check balance
    const balance = await connection.getBalance(mintAuthority.publicKey);
    console.log(`💳 Mint Authority Balance: ${balance / 1_000_000_000} SOL\n`);

    if (balance === 0) {
        console.log('❌ No SOL balance. Please fund the wallet manually:');
        console.log(`   Wallet: ${mintAuthority.publicKey.toBase58()}`);
        console.log('   Visit: https://faucet.solana.com\n');
        
        // Save wallet for future use even if no balance
        const walletData = {
            publicKey: mintAuthority.publicKey.toBase58(),
            secretKey: Array.from(mintAuthority.secretKey)
        };
        fs.writeFileSync('saved-wallet.json', JSON.stringify(walletData, null, 2));
        console.log('💾 Wallet saved for future use');
        return;
    }

    try {
        // Create the token mint
        console.log('🪙 Creating token mint...');
        
        const mint = await createMint(
            connection,
            mintAuthority,    // Payer
            mintAuthority.publicKey,    // Mint authority
            mintAuthority.publicKey,    // Freeze authority
            9    // Decimals (9 is standard for SPL tokens)
        );

        console.log(`✅ Token Mint Created: ${mint.toBase58()}\n`);

        // Create token account for the mint authority
        console.log('🏦 Creating token account...');
        
        const tokenAccount = await getOrCreateAssociatedTokenAccount(
            connection,
            mintAuthority,
            mint,
            mintAuthority.publicKey
        );

        console.log(`✅ Token Account Created: ${tokenAccount.address.toBase58()}\n`);

        // Mint initial supply (1 billion tokens)
        console.log('🔨 Minting initial token supply...');
        
        const initialSupply = 1_000_000_000 * Math.pow(10, 9); // 1B tokens with 9 decimals
        
        await mintTo(
            connection,
            mintAuthority,
            mint,
            tokenAccount.address,
            mintAuthority.publicKey,
            initialSupply
        );

        console.log(`✅ Minted ${initialSupply / Math.pow(10, 9)} GAME tokens\n`);

        // Save important information
        const tokenInfo = {
            mintAddress: mint.toBase58(),
            mintAuthority: mintAuthority.publicKey.toBase58(),
            mintAuthoritySecret: Array.from(mintAuthority.secretKey),
            tokenAccount: tokenAccount.address.toBase58(),
            network: 'devnet',
            decimals: 9,
            initialSupply: initialSupply / Math.pow(10, 9)
        };

        // Write to file
        fs.writeFileSync('token-info.json', JSON.stringify(tokenInfo, null, 2));

        console.log('📋 Token Information:');
        console.log(`   Name: GAME Token`);
        console.log(`   Symbol: GAME`);
        console.log(`   Mint Address: ${mint.toBase58()}`);
        console.log(`   Token Account: ${tokenAccount.address.toBase58()}`);
        console.log(`   Mint Authority: ${mintAuthority.publicKey.toBase58()}`);
        console.log(`   Network: devnet`);
        console.log(`   Decimals: 9`);
        console.log(`   Initial Supply: ${initialSupply / Math.pow(10, 9)} GAME\n`);

        console.log('💾 Token info saved to token-info.json');
        console.log('🎉 Token creation completed successfully!');
        console.log('\n📝 Next Steps:');
        console.log('1. Copy the Mint Address to your .env files');
        console.log('2. Start your backend and frontend services');
        console.log('3. Connect wallet and start gaming!\n');

    } catch (error) {
        console.error('❌ Error creating token:', error);
    }
}

// Run the function
createGameToken().catch(console.error);