const express = require('express') // Importa o framework Express, que facilita a criação de servidores HTTP
const pool = require('./config/database') // Importa a configuração de conexão com o banco de dados (geralmente um pool de conexões MySQL)

// Cria uma função que transforma a consulta ao banco (que usa callbacks) em uma Promise
// Isso permite usar o moderno 'async/await' para deixar o código mais limpo
const queryAsync = (sql, values = [])=> {
    return new Promise((resolve, reject) => {
        pool.query(sql, values, (err, results) => { // Executa o comando SQL no banco de dados
            if (err)  reject(err) // Se der erro na consulta, rejeita a Promise e envia o erro
                else resolve(results) // Se der certo, resolve a Promise entregando os dados (resultados)
        })
    })
}

const app = express() // Instancia o Express para começar a configurar as rotas do seu servidor
app.use(express.json()) // Configura um "middleware" que permite ao Express entender quando você envia dados no formato JSON no corpo (body) da requisição

// Rota principal (página inicial) apenas para testar se a API está online
app.get('/', (req,res) => {
    res.send("API CINEMA") // Responde com um texto simples no navegador ou cliente HTTP
})

// Rota para listar todos os filmes usando a função assíncrona (Promise)
app.get('/filmes', async (req,res) => {
    try {
        // Aguarda a execução da query antes de prosseguir
        const filmes = await queryAsync('SELECT * FROM filme') 

        // Retorna um objeto JSON organizado com os dados do banco
        res.json({
            sucesso: true,
            dados: filmes,
            total: filmes.length
        })
    } catch (erro) { // Caso ocorra qualquer erro na consulta ou no servidor
        console.error('Erro ao listar filmes:', erro) // Loga o erro no terminal para o desenvolvedor ver
        res.status(500).json({ // Responde com status 500 (Erro Interno do Servidor)
            sucesso: false,
            mensagem: 'Erro ao listar filmes',
            erro: erro.message
        })
    }
})

// Define a rota POST para '/filmes'. O 'async' permite usar 'await' para operações no banco.
app.post('/filmes', async(req,res) =>{
    try {
        // Extrai os dados enviados no corpo (body) da requisição
        const {titulo, genero, duracao, classificacao, data_lancamento} = req.body

        // Validação básica: verifica se os campos obrigatórios existem
        if(!titulo || !genero || !duracao){
            return res.status(400).json({
                sucesso: false,
                mensagem: 'Título, genero e ducação são obrigatórios'
            })
        }

        // Validação de tipo: garante que a duração seja um número maior que zero
        if(typeof duracao !== 'number' || duracao <= 0 ){
            return res.status(400).json({
                sucesso: false,
                mensagem: 'Duração deve ser um número positivo.'
            })
        }

        // Cria um objeto limpo para o banco. O .trim() remove espaços em branco extras.
        const novoFilme = {
            titulo: titulo.trim(),
            genero: genero.trim(),
            duracao,
            classificacao: classificacao || null, // Se não enviado, salva como nulo
            data_lancamento: data_lancamento || null
        }

        // Executa a query SQL de inserção usando o objeto 'novoFilme'
        const resultado = await queryAsync('INSERT INTO filme SET ?',[novoFilme])

        // Retorna status 201 (Created) e o ID gerado pelo banco de dados
        res.status(201).json({
            sucesso: true,
            mensagem: 'Filme cadastrado com sucesso.',
            id: resultado.insertId
        })
    } catch (erro) {
        // Se algo der errado, loga no console e avisa o cliente (status 500)
        console.error('Erro ao salvar filme:', erro)
        res.status(500).json({
            sucesso: false,
            mensagem: 'Erro ao salvar filme.',
            erro: erro.message
        })
    }
} )

app.put('/filmes/:id', async (req,res) =>{
    try {
        const {id} = req.params // Pega o ID da URL (ex: /filmes/5)
        const {titulo, genero, duracao, classificacao, data_lancamento} = req.body

        // Verifica se o ID é válido e é um número
        if(!id || isNaN(id)){
            return res.status(400).json({ sucesso: false, mensagem: 'ID filme inválido.' })
        }

        // Verifica se o filme realmente existe antes de tentar atualizar
        const filmeExiste = await queryAsync('SELECT * FROM filme WHERE id = ?', [id])
        if(filmeExiste.length === 0){
            return res.status(404).json({ sucesso: false, mensagem: 'Filme não encontrado.' })
        }

        // Lógica de "Patch parcial": só adiciona ao objeto o que o usuário enviou
        const filmeAtualizado = {}
        if(titulo !== undefined) filmeAtualizado.titulo = titulo.trim()
        if(genero !== undefined) filmeAtualizado.genero = genero.trim()
        if(duracao !== undefined){
            if(typeof duracao !== 'number' || duracao <= 0){
                return res.status(400).json({ sucesso: false, mensagem: 'Duracao deve ser um número positivo.' })
            }
            filmeAtualizado.duracao = duracao
        }
        if(classificacao !== undefined) filmeAtualizado.classificacao = classificacao
        if(data_lancamento !== undefined) filmeAtualizado.data_lancamento = data_lancamento

        // Se o corpo da requisição veio vazio, não há o que atualizar
        if(Object.keys(filmeAtualizado).length === 0){
            return res.status(400).json({ sucesso: false, mensagem: 'Nenhum campo para atualizar' })
        }

        // Executa o comando UPDATE no banco de dados para aquele ID específico
        await queryAsync('UPDATE filme SET ? WHERE id = ?',[filmeAtualizado, id])
        res.json({ sucesso: true, mensagem: 'Filme atualizado.' })

    } catch (erro) {
        console.error('Erro ao atualizar filme:', erro)
        res.status(500).json({ sucesso: false, mensagem: 'Erro ao atualizar filme.', erro: erro.message })
    }
})

app.delete('/filmes/:id', async (req,res) =>{
    try {
        const {id} = req.params

        if(!id || isNaN(id)){
            return res.status(400).json({ sucesso: false, mensagem: 'ID filme inválido.' })
        }

        // Verifica existência antes de deletar
        const filmeExiste = await queryAsync('SELECT * FROM filme WHERE id = ?', [id])
        if(filmeExiste.length === 0){
            return res.status(404).json({ sucesso: false, mensagem: 'Filme não encontrado.' })
        }

        // Executa o comando DELETE
        await queryAsync('DELETE FROM filme WHERE id = ?', [id])

        res.status(200).json({ sucesso: true, mensagem:'Filme apagado' })
    } catch (erro) {
        console.error('Erro ao apagar filme:', erro)
        res.status(500).json({ sucesso: false, mensagem: 'Erro ao apagar filme.', erro: erro.message })
    }
})

app.get('/filmes/:id', async (req, res) => {
    try {
        const { id } = req.params

        if (!id || isNaN(id)) {
            return res.status(400).json({ sucesso: false, mensagem: 'ID de filme inválido.' })
        }

        // Busca o filme no banco
        const filme = await queryAsync('SELECT * FROM filme WHERE id = ?', [id])

        // Se o array retornar vazio, o filme não existe
        if (filme.length === 0) {
            return res.status(404).json({ sucesso: false, mensagem: 'Filme não encontrado' })
        }

        // Retorna os dados do primeiro (e único) item encontrado no array
        res.json({ sucesso: true, dados: filme[0] })

    } catch (erro) {
        console.error('Erro ao encontrar filme:', erro)
        res.status(500).json({ sucesso: false, mensagem: 'Erro ao encontrar filme', erro: erro.message })
    }
});


//===============================================SALAS===============================================


app.get('/salas', async (req, res) => {
    try {
        const salas = await queryAsync('SELECT * FROM sala')
        res.json({ sucesso: true, dados: salas })
    } catch (erro) {
        res.status(500).json({ sucesso: false, mensagem: 'Erro ao listar salas', erro: erro.message })
    }
})

app.get('/salas/:id', async (req, res) => {
    try {
        const { id } = req.params
        const sala = await queryAsync('SELECT * FROM sala WHERE id = ?', [id])

        if (sala.length === 0) {
            return res.status(404).json({ sucesso: false, mensagem: 'Sala não encontrada' })
        }
        res.json({ sucesso: true, dados: sala[0] })
    } catch (erro) {
        res.status(500).json({ sucesso: false, mensagem: 'Erro ao buscar sala' })
    }
})

app.post('/salas', async (req, res) => {
    try {
        const { nome, capacidade } = req.body

        if (!nome || !capacidade) {
            return res.status(400).json({ sucesso: false, mensagem: 'Nome e capacidade são obrigatórios' })
        }

        const novaSala = { nome: nome.trim(), capacidade }
        const resultado = await queryAsync('INSERT INTO sala SET ?', [novaSala])

        res.status(201).json({ sucesso: true, mensagem: 'Sala criada!', id: resultado.insertId })
    } catch (erro) {
        res.status(500).json({ sucesso: false, mensagem: 'Erro ao criar sala' })
    }
})

app.put('/salas/:id', async (req, res) => {
    try {
        const { id } = req.params
        const { nome, capacidade } = req.body

        const existe = await queryAsync('SELECT id FROM sala WHERE id = ?', [id])
        if (existe.length === 0) return res.status(404).json({ mensagem: 'Sala não existe' })

        const dadosAtualizados = {}
        if (nome) dadosAtualizados.nome = nome.trim()
        if (capacidade) dadosAtualizados.capacidade = capacidade

        await queryAsync('UPDATE sala SET ? WHERE id = ?', [dadosAtualizados, id])
        res.json({ sucesso: true, mensagem: 'Sala atualizada com sucesso' })
    } catch (erro) {
        res.status(500).json({ sucesso: false, mensagem: 'Erro ao atualizar' })
    }
})

app.delete('/salas/:id', async (req, res) => {
    try {
        const { id } = req.params
        const resultado = await queryAsync('DELETE FROM sala WHERE id = ?', [id])

        if (resultado.affectedRows === 0) {
            return res.status(404).json({ sucesso: false, mensagem: 'Sala não encontrada' })
        }
        res.json({ sucesso: true, mensagem: 'Sala excluída' })
    } catch (erro) {
        res.status(500).json({ sucesso: false, mensagem: 'Erro ao deletar' })
    }
})

module.exports = app // Exporta a configuração do servidor para ser iniciada em um arquivo principal (geralmente server.js)