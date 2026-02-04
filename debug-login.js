// Test the exact same request as the frontend
fetch('/api/auth/login', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    email: 'admin@amc.pl',
    password: 'admin123'
  })
})
.then(response => {
  console.log('Response status:', response.status);
  console.log('Response headers:', [...response.headers.entries()]);
  return response.text();
})
.then(text => {
  console.log('Response text:', text);
  console.log('Response text length:', text.length);
  
  if (!text) {
    console.error('ERROR: Empty response from server!');
    return;
  }
  
  try {
    const data = JSON.parse(text);
    console.log('Parsed data:', data);
  } catch (parseError) {
    console.error('JSON parse error:', parseError);
    console.error('Raw response:', text);
  }
})
.catch(error => {
  console.error('Fetch error:', error);
});
