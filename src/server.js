const app = require('./app'); // Importa as configurações do Express e as rotas que definimos no outro arquivo
const pool = require('./config/database'); // Importa a configuração de conexão com o banco de dados MySQL

const PORT = 3000; // Define em qual "porta" do computador o servidor vai rodar (3000 é o padrão para desenvolvimento)

// Tenta estabelecer uma conexão inicial com o banco de dados para verificar se as credenciais estão corretas
pool.getConnection((err, connection) => {
    if (err) { // Se houver um erro (ex: senha errada, banco offline)
        console.error('Erro ao conectar no banco:', err); // Exibe o erro detalhado no terminal
        process.exit(1); // Encerra a execução do Node.js imediatamente, pois sem banco a API não funciona
    }

    console.log('Conectado ao MySQL com sucesso! 🎉'); // Se chegou aqui, a conexão foi validada
    connection.release(); // Libera a conexão de volta para o pool (importante para não travar o banco)
});

// Inicia o servidor HTTP para começar a escutar requisições externas
app.listen(PORT, () => {
    console.log(`Servidor rodando na porta ${PORT}`); // Exibe uma mensagem confirmando que a API está pronta para uso
});