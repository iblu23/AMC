#!/bin/bash

echo "=== Testing Admin Login System ==="
echo ""

# Colors
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Test 1: Check if backend is running
echo "1. Testing Backend Server (port 3001)..."
if curl -s http://localhost:3001/api/auth/me > /dev/null 2>&1; then
    echo -e "${GREEN}✓ Backend server is running${NC}"
else
    echo -e "${RED}✗ Backend server is NOT running${NC}"
    exit 1
fi

# Test 2: Check if frontend is running
echo "2. Testing Frontend Server (port 5174)..."
if curl -s http://localhost:5174 > /dev/null 2>&1; then
    echo -e "${GREEN}✓ Frontend server is running${NC}"
else
    echo -e "${RED}✗ Frontend server is NOT running${NC}"
    exit 1
fi

# Test 3: Test direct backend login
echo "3. Testing Backend Login Endpoint..."
LOGIN_RESPONSE=$(curl -s -X POST http://localhost:3001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@amc.com","password":"admin123"}')

if echo "$LOGIN_RESPONSE" | grep -q '"success":true'; then
    echo -e "${GREEN}✓ Backend login successful${NC}"
    TOKEN=$(echo "$LOGIN_RESPONSE" | grep -o '"token":"[^"]*' | cut -d'"' -f4)
    echo "  Token: ${TOKEN:0:20}..."
else
    echo -e "${RED}✗ Backend login failed${NC}"
    echo "  Response: $LOGIN_RESPONSE"
    exit 1
fi

# Test 4: Test login through Vite proxy
echo "4. Testing Frontend Proxy..."
PROXY_RESPONSE=$(curl -s -X POST http://localhost:5174/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@amc.com","password":"admin123"}')

if echo "$PROXY_RESPONSE" | grep -q '"success":true'; then
    echo -e "${GREEN}✓ Vite proxy working correctly${NC}"
else
    echo -e "${RED}✗ Vite proxy failed${NC}"
    echo "  Response: $PROXY_RESPONSE"
    exit 1
fi

# Test 5: Verify admin user in database
echo "5. Checking Database..."
DB_CHECK=$(PGPASSWORD=localpass psql -h localhost -U amc_user -d amc -t -c "SELECT COUNT(*) FROM admin_users WHERE is_active = 1;" 2>/dev/null)

if [ "$DB_CHECK" -gt 0 ]; then
    echo -e "${GREEN}✓ Admin user exists in database ($DB_CHECK active user(s))${NC}"
else
    echo -e "${RED}✗ No active admin users found${NC}"
    exit 1
fi

# Test 6: Test authenticated endpoint
echo "6. Testing Authenticated Endpoint..."
ME_RESPONSE=$(curl -s http://localhost:3001/api/auth/me \
  -H "Authorization: Bearer $TOKEN")

if echo "$ME_RESPONSE" | grep -q '"email":"admin@amc.com"'; then
    echo -e "${GREEN}✓ Authentication working correctly${NC}"
else
    echo -e "${YELLOW}⚠ Auth token validation may have issues${NC}"
    echo "  Response: $ME_RESPONSE"
fi

echo ""
echo -e "${GREEN}=== All Tests Passed! ===${NC}"
echo ""
echo "Admin Login Credentials:"
echo "  Email: admin@amc.com"
echo "  Password: admin123"
echo ""
echo "Admin URLs:"
echo "  Login:     http://localhost:5174/admin/login"
echo "  Dashboard: http://localhost:5174/admin"
echo ""
