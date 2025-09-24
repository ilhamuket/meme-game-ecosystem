#!/bin/bash

# P2E Gaming Platform Setup Script
# This script will set up your complete P2E gaming platform

set -e

echo "🚀 P2E Gaming Platform Setup Starting..."
echo "========================================="

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Function to print colored output
print_status() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

print_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Check if required tools are installed
check_requirements() {
    print_status "Checking requirements..."
    
    # Check Node.js
    if ! command -v node &> /dev/null; then
        print_error "Node.js is not installed. Please install Node.js 18+ from https://nodejs.org/"
        exit 1
    fi
    
    # Check Docker
    if ! command -v docker &> /dev/null; then
        print_error "Docker is not installed. Please install Docker from https://docs.docker.com/get-docker/"
        exit 1
    fi
    
    # Check Docker Compose
    if ! command -v docker-compose &> /dev/null; then
        if ! docker compose version &> /dev/null; then
            print_error "Docker Compose is not installed. Please install Docker Compose"
            exit 1
        fi
    fi
    
    print_success "All requirements met!"
}

# Create project structure
create_structure() {
    print_status "Creating project structure..."
    
    # Create main directories
    mkdir -p {token,backend,frontend}
    mkdir -p backend/{routes,middleware,services,sockets,prisma}
    mkdir -p frontend/src/{components,pages,contexts,services,games}
    mkdir -p frontend/src/games/{ReactionDuel,MemoryPattern,PuzzleRace}
    
    print_success "Project structure created!"
}

# Setup environment files
setup_env_files() {
    print_status "Setting up environment files..."
    
    # Backend .env
    if [ ! -f backend/.env ]; then
        cp backend/.env.example backend/.env 2>/dev/null || cat > backend/.env << EOL
NODE_ENV=development
DATABASE_URL="postgresql://gameuser:gamepass123@localhost:5432/p2e_games"
REDIS_URL="redis://localhost:6379"
JWT_SECRET="your-super-secret-jwt-key-change-in-production-$(openssl rand -hex 32)"
SOLANA_NETWORK=devnet
SOLANA_RPC_URL=https://api.devnet.solana.com
TOKEN_MINT_ADDRESS=""
PORT=3001
SOCKET_PORT=3002
FRONTEND_URL=http://localhost:3000
PLATFORM_FEE_PERCENTAGE=5
MIN_TOKEN_BALANCE=1000000
MAX_CONCURRENT_GAMES=1
EOL
        print_success "Created backend/.env"
    else
        print_warning "backend/.env already exists, skipping..."
    fi
    
    # Frontend .env
    if [ ! -f frontend/.env ]; then
        cp frontend/.env.example frontend/.env 2>/dev/null || cat > frontend/.env << EOL
REACT_APP_API_URL=http://localhost:3001
REACT_APP_SOCKET_URL=http://localhost:3002
REACT_APP_SOLANA_NETWORK=devnet
REACT_APP_SOLANA_RPC_URL=https://api.devnet.solana.com
REACT_APP_TOKEN_MINT=""
REACT_APP_APP_NAME="P2E Gaming Platform"
REACT_APP_APP_VERSION="1.0.0"
REACT_APP_ENABLE_DEV_TOOLS=true
REACT_APP_ENABLE_TOURNAMENTS=false
EOL
        print_success "Created frontend/.env"
    else
        print_warning "frontend/.env already exists, skipping..."
    fi
}

# Install dependencies
install_dependencies() {
    print_status "Installing dependencies..."
    
    # Token dependencies
    if [ -f token/package.json ]; then
        print_status "Installing token dependencies..."
        cd token && npm install && cd ..
        print_success "Token dependencies installed!"
    fi
    
    # Backend dependencies
    if [ -f backend/package.json ]; then
        print_status "Installing backend dependencies..."
        cd backend && npm install && cd ..
        print_success "Backend dependencies installed!"
    fi
    
    # Frontend dependencies
    if [ -f frontend/package.json ]; then
        print_status "Installing frontend dependencies..."
        cd frontend && npm install && cd ..
        print_success "Frontend dependencies installed!"
    fi
}

# Create Solana token
create_token() {
    print_status "Creating Solana token..."
    
    if [ -f token/package.json ] && [ -f token/create-token.js ]; then
        cd token
        
        print_status "Running token creation script..."
        node create-token.js
        
        if [ -f token-info.json ]; then
            # Extract token mint address
            TOKEN_MINT=$(node -p "JSON.parse(require('fs').readFileSync('token-info.json')).mintAddress")
            
            print_success "Token created successfully!"
            print_status "Token Mint Address: $TOKEN_MINT"
            
            # Update environment files with token mint
            cd ..
            sed -i.bak "s/TOKEN_MINT_ADDRESS=\"\"/TOKEN_MINT_ADDRESS=\"$TOKEN_MINT\"/" backend/.env
            sed -i.bak "s/REACT_APP_TOKEN_MINT=\"\"/REACT_APP_TOKEN_MINT=\"$TOKEN_MINT\"/" frontend/.env
            
            # Clean up backup files
            rm -f backend/.env.bak frontend/.env.bak
            
            print_success "Environment files updated with token address!"
        else
            print_error "Token creation failed. Please check the logs above."
            return 1
        fi
        
        cd ..
    else
        print_warning "Token creation files not found, skipping..."
    fi
}

# Setup database
setup_database() {
    print_status "Setting up database..."
    
    if [ -f backend/package.json ] && [ -f backend/prisma/schema.prisma ]; then
        cd backend
        
        print_status "Starting database services..."
        docker-compose up -d postgres redis
        
        print_status "Waiting for database to be ready..."
        sleep 10
        
        print_status "Running database migrations..."
        npx prisma migrate dev --name init
        
        print_status "Generating Prisma client..."
        npx prisma generate
        
        print_status "Seeding database..."
        npx prisma db seed
        
        cd ..
        print_success "Database setup completed!"
    else
        print_warning "Database setup files not found, skipping..."
    fi
}

# Build and start services
start_services() {
    print_status "Starting all services..."
    
    # Start with Docker Compose
    docker-compose up -d
    
    print_status "Waiting for services to start..."
    sleep 15
    
    # Check if services are running
    if docker-compose ps | grep -q "Up"; then
        print_success "Services started successfully!"
        
        echo ""
        echo "🎉 Setup Complete!"
        echo "=================="
        echo ""
        print_success "Your P2E Gaming Platform is ready!"
        echo ""
        echo "🌐 Frontend:    http://localhost:3000"
        echo "🔧 Backend API: http://localhost:3001"
        echo "📊 Database:    postgresql://localhost:5432/p2e_games"
        echo "⚡ Redis:       redis://localhost:6379"
        echo ""
        echo "📋 Next Steps:"
        echo "1. Visit http://localhost:3000 to access the platform"
        echo "2. Connect your Solana wallet (Phantom/Solflare)"
        echo "3. Get devnet SOL from https://faucet.solana.com"
        echo "4. Start playing games!"
        echo ""
        
        # Show token info if available
        if [ -f token/token-info.json ]; then
            TOKEN_MINT=$(node -p "JSON.parse(require('fs').readFileSync('token/token-info.json')).mintAddress" 2>/dev/null)
            echo "🪙 Your Game Token:"
            echo "   Mint Address: $TOKEN_MINT"
            echo "   Network: Devnet"
            echo ""
        fi
        
        print_warning "Note: Make sure to fund your wallet with devnet SOL!"
        
    else
        print_error "Some services failed to start. Check logs with: docker-compose logs"
        return 1
    fi
}

# Cleanup function
cleanup() {
    if [ "$?" != "0" ]; then
        print_error "Setup failed. Cleaning up..."
        docker-compose down 2>/dev/null || true
    fi
}

# Set trap for cleanup
trap cleanup EXIT

# Main execution
main() {
    echo ""
    print_status "Starting P2E Gaming Platform setup..."
    echo ""
    
    check_requirements
    create_structure
    setup_env_files
    install_dependencies
    
    # Ask user if they want to create token
    echo ""
    read -p "Do you want to create a new Solana token? (y/N): " -n 1 -r
    echo ""
    if [[ $REPLY =~ ^[Yy]$ ]]; then
        create_token
    else
        print_warning "Skipping token creation. You'll need to set TOKEN_MINT_ADDRESS manually."
    fi
    
    setup_database
    start_services
}

# Run main function
main "$@"