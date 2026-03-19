const mysql = require('mysql2') // Importa a biblioteca mysql2, que é mais rápida e segura que a 'mysql' original

require('dotenv').config() // Carrega as variáveis do arquivo .env para o process.env, protegendo dados sensíveis como senhas

// Cria um "Pool" (piscina) de conexões, em vez de uma conexão única
const pool = mysql.createPool({
    host: process.env.DB_HOST,      // Endereço do servidor do banco (ex: localhost ou um IP na nuvem)
    user: process.env.DB_USER,      // O nome de usuário do seu banco de dados
    password: process.env.DB_PASSWORD, // A senha secreta para acessar o banco
    database: process.env.DB_NAME,  // O nome específico do banco de dados (schema) que você vai usar
    port: process.env.DB_PORT,      // A porta do MySQL (o padrão costuma ser 3306)
    
    waitForConnections: true,       // Se todas as conexões estiverem ocupadas, o sistema espera uma vagar em vez de dar erro
    connectionLimit: 10,            // Define o máximo de 10 conexões simultâneas (evita sobrecarregar o banco)
    queueLimit: 0                   // Limite de requisições na fila de espera (0 significa que a fila é infinita)
})

module.exports = pool // Exporta o pool para que outros arquivos possam fazer consultas (queries) no banco
module.exports = pool