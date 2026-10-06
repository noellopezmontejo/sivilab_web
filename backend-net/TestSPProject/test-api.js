
async function testApi() {
    try {
        const loginRes = await fetch('http://localhost:5128/api/auth/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ 
                UsernameOrEmail: 'admin@sivilab.gob.mx', 
                Password: 'admin', // assuming this since I don't know the DB password for sure, wait, what is the password?
                Type: 'INTERNAL' 
            })
        });
        const loginData = await loginRes.json();
        console.log("Token length:", loginData.token?.length);
        
        const res = await fetch('http://localhost:5128/api/consejeros/buscadores/72228/recommended', {
            headers: { Authorization: `Bearer ${loginData.token}` }
        });
        const data = await res.json();
        console.log("Vacantes recibidas:", data.length);
        if (data.length > 0) {
            console.log("First vacante:", JSON.stringify(data[0].vacante, null, 2));
        }
    } catch(e) {
        console.error(e);
    }
}
testApi();
