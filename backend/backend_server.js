const express = require('express');
const mysql = require('mysql2');
const cors = require('cors');
const bcrypt = require('bcrypt'); // Para criptografar a senha
const jwt = require('jsonwebtoken'); // Para gerar token JWT
const app = express();
const port = 3000;
const multer = require('multer');
const upload = multer({ storage: multer.memoryStorage() });
const bodyParser = require('body-parser');
const mongoose = require('mongoose');
const fs = require('fs');
const path = require('path');
const nodemailer = require('nodemailer');
const crypto = require('crypto');
const { google } = require('googleapis');
const cron = require('node-cron');
const webPush = require('web-push');
const OAuth2 = google.auth.OAuth2;
const rateLimit = require('express-rate-limit');
const pidusage = require('pidusage');

require('dotenv').config({ path: __dirname + '/../token.env' });

const CLIENT_ID = "Seu_Client_ID_aqui.apps.googleusercontent.com";
const CLIENT_SECRET = "Seu_Client_Secret_aqui";
const REDIRECT_URI = 'https://developers.google.com/oauthplayground';
const REFRESH_TOKEN = "Seu_Refresh_Token_aqui";

const oAuth2Client = new google.auth.OAuth2(CLIENT_ID, CLIENT_SECRET, REDIRECT_URI);
oAuth2Client.setCredentials({ refresh_token: REFRESH_TOKEN });
// Cache do token de acesso
let cachedAccessToken = null;
let tokenExpiry = null;

const vapidKeys = {
  publicKey: 'Sua_Public_Key_aqui',
  privateKey: 'Sua_Private_Key_aqui',
};

webPush.setVapidDetails(
  'mailto:seu_email', // Email de contato
  vapidKeys.publicKey,
  vapidKeys.privateKey
);

async function getValidAccessToken() {
  // Se temos um token válido em cache, retornamos ele
  if (cachedAccessToken && tokenExpiry && tokenExpiry > Date.now()) {
    return cachedAccessToken;
  }

  try {
    // Obtém novo token
    const { token, res } = await oAuth2Client.getAccessToken();

    // Atualiza cache
    cachedAccessToken = token;
    // Define expiração para 1 hora antes do tempo real (margem de segurança)
    tokenExpiry = Date.now() + (res.data.expires_in * 1000) - 3600000;

    return token;
  } catch (error) {
    console.error('Erro ao obter access token:', error);
    throw error;
  }
}

async function sendMail(email, mensagem) {
  try {
    const accessToken = await getValidAccessToken();

    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        type: 'OAuth2',
        user: 'seu_email',
        clientId: CLIENT_ID,
        clientSecret: CLIENT_SECRET,
        refreshToken: REFRESH_TOKEN,
        accessToken: accessToken,
      },
    });

    const mailOptions = {
      from: 'seu_email',
      to: email,
      subject: 'Aviso',
      text: mensagem,
    };

    const result = await transporter.sendMail(mailOptions);
    return result;
  } catch (error) {
    console.error('Erro ao enviar e-mail:', error);
    throw error;
  }
}

function enviarNotificacao(usuarioId, diasRestantes, subscription) {
  // Determina o tipo de mensagem
  let titulo, mensagem;
  const isAtrasado = diasRestantes < 0;

  if (isAtrasado) {
    const diasAtraso = Math.abs(diasRestantes);
    titulo = '📢 Empréstimo Atrasado!';
    mensagem = `Você está com ${diasAtraso} ${diasAtraso === 1 ? 'dia' : 'dias'} de atraso.`;
  } else {
    titulo = '🔔 Lembrete de Devolução';
    mensagem = diasRestantes === 0
      ? 'Hoje é o último dia para devolução!'
      : `Faltam ${diasRestantes} dias para a devolução.`;
  }

  // Enviar notificação push
  if (subscription) {
    enviarNotificacaoPush(subscription, mensagem, titulo);
  }
  connection.promise().query(
    'INSERT INTO Notificacoes (usuario_id, mensagem) VALUES (?, ?)',
    [usuarioId, mensagem]
  ).then(() => {
    console.log('Notificação salva no banco de dados');
  }).catch(err => {
    console.error('Erro ao salvar notificação:', err);
  });
}

const enviarNotificacaoPush = async (subscription, mensagem, titulo) => {
  const payload = JSON.stringify({ title: titulo, body: mensagem });
  try {
    await webPush.sendNotification(subscription, payload);
    console.log('Notificação enviada com sucesso');
  } catch (error) {
    console.error('Erro ao enviar notificação:', error);
    throw error; // Propaga o erro para ser tratado na função chamadora
  }
};

const limiter = rateLimit({
  windowMs: 10 * 60 * 1000, // 10 minutos
  max: 1000, // Limite de 100 requisições por IP a cada 10 min
  message: 'Muitas requisições do mesmo IP, tente novamente mais tarde.',
});

/*setInterval(() => {
  pidusage(process.pid, (err, stats) => {
    console.log(`CPU: ${stats.cpu.toFixed(2)}% | Memória: ${(stats.memory / 1024 / 1024).toFixed(2)} MB`);
  });
}, 1000);*/

module.exports = { enviarNotificacaoPush };

/*
// Redireciona para HTTPS para não conectar pelo IP do servidor
app.use((req, res, next) => {
  if (!req.secure && req.get('X-Forwarded-Proto') !== 'https' && process.env.NODE_ENV === "production") {
    return res.redirect(`https://laboratoriohardware.com.br${req.url}`);
  }
  next();
});
*/

// Aumente o limite de tamanho para o corpo da requisição
app.use(bodyParser.json({ limit: '10mb' })); // Aumente o limite conforme necessário
app.use(bodyParser.urlencoded({ limit: '10mb', extended: true }));
app.use(cors());
app.use(express.json());
app.use(limiter);

require('dotenv').config({ path: '../token.env' });

// Configura onde e como salvar os arquivos
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/'); // Pasta onde os arquivos serão salvos
  },
  filename: (req, file, cb) => {
    cb(null, `${Date.now()}-${file.originalname}`); // Nome único para o arquivo
  },
});

// Conexão com o banco de dados MySQL remoto
const connection = mysql.createPool({
  host: 'IP_do_Servidor', // IP do servidor MySQL
  user: 'Seu_nome_de_usuario',    // Usuário do banco de dados
  password: 'Sua_senha',  // Senha do banco
  database: 'nome_do_banco', // Nome do banco de dados
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

// Agendar a verificação diária às 8:00 AM
cron.schedule('0 8 * * *', () => {
  //console.log('Verificando empréstimos próximos do prazo...');
  // Simular uma requisição para a rota de verificação
  fetch('/api/verificar-emprestimos')
    .then(response => response.json())
    .then(data => console.log(data))
    .catch(err => console.error('Erro ao verificar empréstimos:', err));
  fetch('/api/verificar-pedidos')
    .then(response => response.json())
    .then(data => console.log(data))
    .catch(err => console.error('Erro ao verificar pedidos:', err));
});
/*
// Teste manual com a configuração de proxy
async function testarVerificacao() {
  try {
    console.log('Iniciando teste manual via proxy...');
    
    // Note que usamos /api/verificar-emprestimos (rota do proxy)
    const response = await fetch('http://localhost:3000/verificar-emprestimos', {
      headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/json'
      }
    });
    
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    
    const data = await response.json();
    console.log('Resposta do servidor:', data);
    
  } catch (error) {
    console.error('Erro no teste manual:', error);
    
    // Verifique se o erro é de CORS
    if (error.message.includes('Failed to fetch')) {
      console.error('Possível problema de:');
      console.error('1. Configuração do proxy no vite.config.ts');
      console.error('2. Servidor backend não está respondendo');
      console.error('3. Rota não existe no backend');
    }
  }
}

testarVerificacao(); */

app.get('/dados', (req, res) => {
  res.json({ message: 'Dados carregados com sucesso' });
});

// Rota de cadastro
app.post('/api/cadastro', (req, res) => {
  console.log('Rota /cadastro acessada');
  const { nome, email, celular, matricula, senha } = req.body;

  // Verifica se todos os campos foram fornecidos
  if (!nome || !email || !celular || !matricula || !senha) {
    console.log('Todos os campos são obrigatórios');
    return res.status(400).json({
      status: 'error',
      field: 'all',
      message: 'Todos os campos são obrigatórios',
    });
  }

  // Array para armazenar erros encontrados
  const errors = [];

  // Verifica se a matrícula já existe
  connection.query('SELECT * FROM Usuarios WHERE matricula = ?', [matricula], (err, matriculaResults) => {
    if (err) {
      console.error('Erro ao verificar matrícula:', err);
      return res.status(500).json({
        status: 'error',
        message: 'Erro ao verificar duplicação de dados',
      });
    }

    if (matriculaResults.length > 0) {
      console.log('Matrícula já cadastrada');
      errors.push({ field: 'matricula', message: 'Matrícula já cadastrada' });
    }

    // Verifica se o email já existe
    connection.query('SELECT * FROM Usuarios WHERE email = ?', [email], (err, emailResults) => {
      if (err) {
        console.error('Erro ao verificar email:', err);
        return res.status(500).json({
          status: 'error',
          message: 'Erro ao verificar duplicação de dados',
        });
      }

      if (emailResults.length > 0) {
        console.log('Email já cadastrado');
        errors.push({ field: 'email', message: 'Email já cadastrado' });
      }

      // Verifica se o celular já existe
      connection.query('SELECT * FROM Usuarios WHERE celular = ?', [celular], (err, celularResults) => {
        if (err) {
          console.error('Erro ao verificar celular:', err);
          return res.status(500).json({
            status: 'error',
            message: 'Erro ao verificar duplicação de dados',
          });
        }

        if (celularResults.length > 0) {
          console.log('Celular já cadastrado');
          errors.push({ field: 'celular', message: 'Celular já cadastrado' });
        }

        // Se houver erros, retorna todos
        if (errors.length > 0) {
          return res.status(400).json({
            status: 'error',
            errors: errors,
          });
        }

        // Criptografando a senha antes de salvar
        bcrypt.hash(senha, 10, (err, hashedPassword) => {
          if (err) {
            console.error('Erro ao criptografar a senha', err);
            return res.status(500).json({
              status: 'error',
              message: 'Erro interno do servidor',
            });
          }

          // Inserindo os dados no banco
          const query = 'INSERT INTO Usuarios (nome, email, celular, matricula, senha) VALUES (?, ?, ?, ?, ?)';
          connection.query(query, [nome, email, celular, matricula, hashedPassword], (err, results) => {
            if (err) {
              console.error('Erro ao inserir dados: ', err);
              return res.status(500).json({
                status: 'error',
                message: 'Erro ao salvar usuário',
              });
            }

            // Gerar um token de verificação e enviar e-mail
            const token = crypto.randomBytes(20).toString('hex');
            const verificationLink = `/api/verificar-email/${token}`;

            // Salvar o token de verificação no banco
            connection.query('UPDATE Usuarios SET token_verificacao = ? WHERE email = ?', [token, email], (err) => {
              if (err) {
                console.error('Erro ao salvar token de verificação', err);
              }
            });

            // Função para enviar o e-mail de verificação
            const sendVerificationEmail = (email, verificationLink) => {
              // Configuração do transporte (email)
              const transporter = nodemailer.createTransport({
                service: 'gmail', // Ou outro serviço de e-mail
                auth: {
                  user: 'seu_e-mail', // Coloque seu e-mail
                  pass: 'sua_senha', // Coloque sua senha ou use OAuth2 para maior segurança
                },
              });

              // Configuração do e-mail
              const mailOptions = {
                from: 'seu_email', // Remetente
                to: email, // Destinatário
                subject: 'Verifique seu e-mail',
                text: `Por favor, clique no seguinte link para verificar seu e-mail: ${verificationLink}`,
              };

              // Enviar o e-mail
              transporter.sendMail(mailOptions, (error, info) => {
                console.log('Enviando e-mail de verificação para:', email);
                console.log('Link de verificação gerado:', verificationLink);

                if (error) {
                  console.log('Erro ao enviar e-mail:', error);
                  return res.status(500).json({
                    status: 'error',
                    message: 'Erro ao enviar e-mail de verificação',
                  });
                } else {
                  console.log('E-mail de verificação enviado:', info.response);
                }
              });
            };

            // Enviar e-mail de verificação
            sendVerificationEmail(email, verificationLink);

            res.status(201).json({
              status: 'success',
              message: 'Usuário cadastrado com sucesso!',
            });
          });
        });
      });
    });
  });
});

// Rota de verificação de e-mail
app.get('/api/verificar-email/:token', (req, res) => {
  const { token } = req.params;

  // Verifica o token no banco de dados
  connection.query('SELECT * FROM Usuarios WHERE token_verificacao = ?', [token], (err, results) => {
    if (err) {
      console.error('Erro ao verificar token:', err);
      return res.status(500).json({ status: 'error', message: 'Erro ao verificar token' });
    }

    if (results.length === 0) {
      return res.status(400).json({ status: 'error', message: 'Token inválido ou expirado' });
    }

    // Marca o e-mail como verificado
    connection.query('UPDATE Usuarios SET email_verificado = ?, token_verificacao = NULL WHERE token_verificacao = ?', [true, token], (err) => {
      if (err) {
        console.error('Erro ao atualizar e-mail:', err);
        return res.status(500).json({ status: 'error', message: 'Erro ao atualizar e-mail' });
      }
      console.log('E-mail verificado com sucesso para o token:', token);
      res.status(200).json({ status: 'success', message: 'E-mail verificado com sucesso!' });
    });
  });
});

//Rota de adicionar ferramenta
app.post('/api/addferramenta', autenticarToken, upload.single('foto'), (req, res) => {
  console.log('Rota /nova ferramenta acessada');
  const { nome, descricao, estado, preco, quantidade_total, finalidade, categoria, condicoes_uso, qtd_max_emprestimo, especificacoes } = req.body;
  const foto = req.file ? req.file.buffer : null;
  const userNome = req.user.nome;

  if (!nome || !estado || !preco || !quantidade_total || !finalidade || !categoria || !qtd_max_emprestimo || !descricao) {
    console.log('Preenche os campos obrigatórios!');
    return res.status(400).json({
      status: 'error',
      field: 'all',
      message: 'Preenche os campos obrigatórios!',
    });
  }

  const errors = [];

  connection.query('SELECT * FROM Ferramentas WHERE nome = ?', [nome], (err, nomeResults) => {
    if (err) {
      console.error('Erro ao verificar o nome da ferramenta:', err);
      return res.status(500).json({
        status: 'error',
        message: 'Erro ao verificar duplicação de dados',
      });
    }

    if (nomeResults.length > 0) {
      console.log('Ferramenta já cadastrada');
      errors.push({ message: 'Ferramenta já cadastrada' });
    }

    if (errors.length > 0) {
      return res.status(400).json({
        status: 'error',
        errors: errors,
      });
    }

    const query = `INSERT INTO Ferramentas (nome, descricao, estado, preco, foto, 
    quantidade_total, finalidade, categoria, condicoes_uso, qtd_max_emprestimo, 
    especificacoes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;
    connection.query(query, [nome, descricao, estado, preco, foto, quantidade_total, finalidade,
      categoria, condicoes_uso, qtd_max_emprestimo, especificacoes], (err, results) => {
        if (err) {
          console.error('Erro ao inserir dados: ', err);
          return res.status(500).json({
            status: 'error',
            message: 'Erro ao salvar ferramenta',
          });
        }
        const id_relacionado = results.insertId; // ID do pedido criado

        res.status(201).json({
          status: 'success',
          message: 'Ferramenta cadastrada com sucesso!',
        });

        const mensagem = `O item ${nome} foi adicionado ao inventário por ${userNome}.`;

        connection.promise().query(
          'INSERT INTO HistoricoInventario (mensagem, tipo, id_relacionado) VALUES (?, ?, ?)',
          [mensagem, 'adicao_ferramenta', id_relacionado]
        );
      });
  });
});

app.post('/upload', upload.single('file'), (req, res) => {
  if (!req.file) {
    return res.status(400).send('Nenhum arquivo enviado.');
  }

  const fileBuffer = req.file.buffer;
  console.log(fileBuffer);

  res.send('Arquivo recebido com sucesso.');
});

// Rota de login
app.post('/api/login', (req, res) => {
  console.log('Rota /login acessada');
  const { mat_cel, senha } = req.body;

  if (!mat_cel || !senha) {
    console.log('Login e Senha são obrigatórios!');
    return res.status(400).json({ status: 'error', field: 'all', message: 'Login e Senha são obrigatórios!' });
  }

  // Buscando o usuário no banco de dados
  connection.query('SELECT id_usuario AS id, nome, email, tipo_usuario, email_verificado, senha, matricula, celular FROM Usuarios WHERE matricula = ? OR email = ?', [mat_cel, mat_cel], (err, results) => {
    if (err) {
      console.error('Erro na consulta de login:', err);
      return res.status(500).json({ status: 'error', message: 'Erro ao verificar login' });
    }

    if (results.length === 0) {
      console.log('Usuário não encontrado');
      return res.status(404).json({ status: 'error', field: 'mat_cel', message: 'Usuário não encontrado' });
    }

    const usuario = results[0];
    // Verificar se o e-mail foi verificado
    if (usuario.email_verificado === 0 && usuario.tipo_usuario === 'aluno') {
      return res.status(400).json({
        status: 'error',
        field: 'email',
        message: 'Por favor, verifique seu e-mail.',
      });
    }

    // Comparando a senha fornecida com a senha criptografada
    bcrypt.compare(senha, usuario.senha, (err, result) => {
      if (err) {
        console.error('Erro ao comparar a senha', err);
        return res.status(500).json({ status: 'error', message: 'Erro ao verificar senha' });
      }

      if (!result) {
        console.log('Senha incorreta');
        return res.status(401).json({ status: 'error', field: 'senha', message: 'Senha incorreta' });
      }

      // Gerando o token JWT para autenticação
      const token = jwt.sign(
        { id: usuario.id, nome: usuario.nome, email: usuario.email, tipo_usuario: usuario.tipo_usuario, matricula: usuario.matricula, celular: usuario.celular },
        process.env.JWT_SECRET, // Chave secreta do .env
        { expiresIn: '1h' } // Token expira em 1 hora
      );

      res.status(200).json({
        status: 'success',
        message: 'Login bem-sucedido!',
        token,
        user: { id: usuario.id, nome: usuario.nome, email: usuario.email, tipo_usuario: usuario.tipo_usuario }
      });
    });
  });
});

// Middleware para proteger rotas
function autenticarToken(req, res, next) {
  console.log('autenticarToken middleware called');
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    console.log('token nao fornecido');
    return res.status(401).json({ status: 'error', message: 'Token não fornecido' });
  }

  jwt.verify(token, process.env.JWT_SECRET, (err, decoded) => {
    if (err) {
      return res.status(403).json({ status: 'error', message: 'Token inválido ou expirado' });
    }
    //console.log('Decoded Token:', decoded);
    req.user = decoded; // Adiciona o usuário à requisição
    next(); // Passa para a próxima middleware ou rota
  });
}

// Rota pra decodificar o token
app.get('/api/user', autenticarToken, async (req, res) => {
  console.log('GET /api/user route called');
  const token = req.headers.authorization.split(' ')[1]; // Exemplo de como pegar o token
  try {

    const decodedToken = jwt.verify(token, 'senha_do_token'); // A chave usada para verificar o token
    const { nome, email, id, tipo_usuario, celular, matricula } = decodedToken; // Extraindo os dados do token

    res.json({ nome, email, id, tipo_usuario, celular, matricula }); // Envia os dados de volta para o frontend
    const userId = req.user.id;
    console.log(`User ID from token: ${userId}`);

  } catch (error) {
    console.error('Error fetching user data:', error);
    res.status(500).send('Internal Server Error');
  }
});

// Rota para pegar a foto do usuario
app.get('/api/foto_user/:id', async (req, res) => {
  const { id } = req.params;

  try {
    const [foto] = await connection.promise().query(
      'SELECT foto FROM Usuarios WHERE id_usuario = ?',
      [id]
    );

    // Função para converter arquivo de imagem para Base64
    const getImageBase64 = (filePath) => {
      try {
        const image = fs.readFileSync(filePath); // Lê o arquivo da imagem
        return image.toString('base64'); // Converte o arquivo para base64
      } catch (error) {
        console.error('Erro ao ler imagem:', error);
        return null; // Retorna null se não conseguir ler a imagem
      }
    };

    // Caminho do placeholder (imagem padrão)
    const placeholderPath = path.join(__dirname, '..', '/src/images/produto-sem-imagem.png');
    // Verifica se a foto é nula ou indefinida
    if (foto.length > 0 && foto[0].foto) {
      // Converte o Buffer para base64 e cria a URL completa com o tipo de imagem
      console.log('entrou');
      const fotoBuffer = foto[0].foto; // Supondo que `foto` seja um Buffer
      const fotoBase64 = fotoBuffer.toString('base64');
      // Decodifica a string Base64 (se necessário)
      const decodedBase64 = Buffer.from(fotoBase64, 'base64').toString('utf8');
      return res.json({ foto: decodedBase64 });
    } else {
      // Se a foto for NULL, pode retornar uma imagem de placeholder
      const placeholderBase64 = getImageBase64(placeholderPath);
      return res.json({ foto: `data:image/png;base64,${placeholderBase64}` });
    }
  } catch (error) {
    console.error('Erro ao buscar status do pedido:', error);
    res.status(500).json({ error: 'Erro interno no servidor' });
  }
});

// Rota para colocar/trocar foto usuario
app.post('/api/update_foto_user', async (req, res) => {
  const { foto } = req.body; // Recebe a foto em Base64
  const token = req.headers.authorization?.split(' ')[1]; // Extrai o token do cabeçalho

  if (!token) {
    return res.status(401).json({ success: false, message: 'Token não fornecido.' });
  }

  try {
    // Verifica o token e obtém o ID do usuário
    const decoded = jwt.verify(token, 'senha_do_token'); // Use a mesma chave secreta do login
    const userId = decoded.id;

    // Atualiza a foto do usuário no banco de dados
    await connection.promise().query(
      'UPDATE Usuarios SET foto = ? WHERE id_usuario = ?',
      [foto, userId] // Salva a foto em Base64 no banco de dados
    );

    res.json({ success: true, message: 'Foto atualizada com sucesso!' });
  } catch (error) {
    console.error('Erro ao atualizar a foto:', error);
    res.status(500).json({ success: false, message: 'Erro ao atualizar a foto.' });
  }
});

// Exporte corretamente a função autenticarToken
module.exports = autenticarToken;

// Rota de histórico dos usuários (Empréstimos)
app.get('/api/loans', autenticarToken, async (req, res) => {
  console.log('GET /api/loans route called');
  try {
    // A consulta SQL agora inclui os JOINs para buscar os nomes e a foto da ferramenta
    const [loans] = await connection.promise().query(`
      SELECT 
        E.id_emprestimo, 
        E.id_usuario, 
        U.nome AS nome_usuario,
        E.id_ferramenta,
        F.nome AS nome_ferramenta,
        F.foto AS foto_ferramenta,
        E.data_emprestimo,
        E.data_devolucao,
        E.status,
        E.estado,
        E.visto,
        E.observ,
        E.quantidade,
        E.foto AS foto_devolucao
      FROM Emprestimos E
      JOIN Usuarios U ON E.id_usuario = U.id_usuario
      JOIN Ferramentas F ON E.id_ferramenta = F.id_ferramenta
      WHERE E.id_usuario = ?
    `, [req.user.id]);

    // Caminho do placeholder (imagem padrão)
    const placeholderPath = path.join(__dirname, '..', '/src/images/produto-sem-imagem.png'); // Ajuste conforme a localização da imagem

    // Função para converter arquivo de imagem para Base64
    const getImageBase64 = (filePath) => {
      try {
        const image = fs.readFileSync(filePath); // Lê o arquivo da imagem
        return image.toString('base64'); // Converte o arquivo para base64
      } catch (error) {
        console.error('Erro ao ler imagem:', error);
        return null; // Retorna null se não conseguir ler a imagem
      }
    };

    // Formatando as datas no formato DD-MM-AAAA e convertendo as fotos
    const formattedLoans = loans.map(loan => {

      // Verifica se a foto da ferramenta é nula ou indefinida
      if (loan.foto_devolucao) {
        console.log('Ferramentas encontradas:', loan);
        const fotoBase64 = loan.foto_devolucao.toString('base64');
        return {
          ...loan,
          foto_ferramenta: `data:image/jpeg;base64,${fotoBase64}`,
        };
      }
      else if (loan.foto_ferramenta) {
        console.log('tem foto');
        // Log das ferramentas para depuração
        console.log('Ferramentas encontradas:', loan);
        const fotoBase64 = loan.foto_ferramenta.toString('base64');
        return {
          ...loan,
          foto_ferramenta: `data:image/jpeg;base64,${fotoBase64}`,
        };
      } else {
        // Se a foto for NULL, retorna uma imagem de placeholder
        // Log das ferramentas para depuração
        console.log('Ferramentas encontradas:', loan);
        const placeholderBase64 = getImageBase64(placeholderPath);
        fotoBase64 = placeholderBase64 ? `data:image/png;base64,${placeholderBase64}` : '';
        return {
          ...loan,
          foto_ferramenta: fotoBase64,
        };
      }

    });
    // Retorna os dados diretamente com as imagens convertidas para base64
    res.json(formattedLoans);
  } catch (error) {
    console.error('Erro ao buscar empréstimos:', error);
    if (error.code === 'ER_ACCESS_DENIED_ERROR') {
      res.status(403).json({ message: 'Acesso negado ao banco de dados' });
    } else {
      res.status(500).json({ message: 'Erro interno do servidor' });
    }
  }
});

// Rota de histórico dos admins (Empréstimos)
app.get('/api/loans-adm', autenticarToken, async (req, res) => {
  console.log('GET /api/loans route called');
  try {
    // A consulta SQL agora inclui os JOINs para buscar os nomes e a foto da ferramenta
    const [loans] = await connection.promise().query(`
      SELECT 
        E.id_emprestimo, 
        E.id_usuario, 
        U.nome AS nome_usuario,
        E.id_ferramenta,
        F.nome AS nome_ferramenta,
        F.foto AS foto_ferramenta,
        E.data_emprestimo,
        E.data_devolucao,
        E.status,
        E.estado,
        E.visto,
        E.observ,
        E.quantidade,
        E.foto AS foto_devolucao
      FROM Emprestimos E
      JOIN Usuarios U ON E.id_usuario = U.id_usuario
      JOIN Ferramentas F ON E.id_ferramenta = F.id_ferramenta
    `);

    // Caminho do placeholder (imagem padrão)
    const placeholderPath = path.join(__dirname, '..', '/src/images/produto-sem-imagem.png'); // Ajuste conforme a localização da imagem

    // Função para converter arquivo de imagem para Base64
    const getImageBase64 = (filePath) => {
      try {
        const image = fs.readFileSync(filePath); // Lê o arquivo da imagem
        return image.toString('base64'); // Converte o arquivo para base64
      } catch (error) {
        console.error('Erro ao ler imagem:', error);
        return null; // Retorna null se não conseguir ler a imagem
      }
    };

    // Formatando as datas no formato DD-MM-AAAA e convertendo as fotos
    const formattedLoans = loans.map(loan => {

      // Verifica se a foto da ferramenta é nula ou indefinida
      if (loan.foto_devolucao) {
        console.log('Ferramentas encontradas:', loan);
        const fotoBase64 = loan.foto_devolucao.toString('base64');
        return {
          ...loan,
          foto_ferramenta: `data:image/jpeg;base64,${fotoBase64}`,
        };
      }
      else if (loan.foto_ferramenta) {
        console.log('tem foto');
        // Log das ferramentas para depuração
        console.log('Ferramentas encontradas:', loan);
        const fotoBase64 = loan.foto_ferramenta.toString('base64');
        return {
          ...loan,
          foto_ferramenta: `data:image/jpeg;base64,${fotoBase64}`,
        };
      } else {
        // Se a foto for NULL, retorna uma imagem de placeholder
        // Log das ferramentas para depuração
        console.log('Ferramentas encontradas:', loan);
        const placeholderBase64 = getImageBase64(placeholderPath);
        fotoBase64 = placeholderBase64 ? `data:image/png;base64,${placeholderBase64}` : '';
        return {
          ...loan,
          foto_ferramenta: fotoBase64,
        };
      }

    });
    // Retorna os dados diretamente com as imagens convertidas para base64
    res.json(formattedLoans);
  } catch (error) {
    console.error('Erro ao buscar empréstimos:', error);
    if (error.code === 'ER_ACCESS_DENIED_ERROR') {
      res.status(403).json({ message: 'Acesso negado ao banco de dados' });
    } else {
      res.status(500).json({ message: 'Erro interno do servidor' });
    }
  }
});

// Rota de histórico (Vendas/Compra)
app.get('/api/compras', autenticarToken, async (req, res) => {
  console.log('GET /api/compras route called');
  try {
    // A consulta SQL agora inclui os JOINs para buscar os nomes e a foto da ferramenta
    const [compras] = await connection.promise().query(`
      SELECT 
        E.id_venda, 
        E.id_usuario, 
        U.nome AS nome_usuario,
        E.id_ferramenta,
        F.nome AS nome_ferramenta,
        F.foto AS foto_ferramenta,
        E.quantidade,
        E.valor_total,
        E.data_venda
      FROM Vendas E
      JOIN Usuarios U ON E.id_usuario = U.id_usuario
      JOIN Ferramentas F ON E.id_ferramenta = F.id_ferramenta
      WHERE E.id_usuario = ?
    `, [req.user.id]);

    // Caminho do placeholder (imagem padrão)
    const placeholderPath = path.join(__dirname, '..', '/src/images/produto-sem-imagem.png'); // Ajuste conforme a localização da imagem

    // Função para converter arquivo de imagem para Base64
    const getImageBase64 = (filePath) => {
      try {
        const image = fs.readFileSync(filePath); // Lê o arquivo da imagem
        return image.toString('base64'); // Converte o arquivo para base64
      } catch (error) {
        console.error('Erro ao ler imagem:', error);
        return null; // Retorna null se não conseguir ler a imagem
      }
    };

    // Formatando as datas no formato DD-MM-AAAA e convertendo as fotos
    const formattedCompras = compras.map(compra => {
      /*const formatDate = (date) => {
        const d = new Date(date);
        return `${d.getDate().toString().padStart(2, '0')}-${(d.getMonth() + 1).toString().padStart(2, '0')}-${d.getFullYear()}`;
      };*/

      // Verifica se a foto da ferramenta é nula ou indefinida
      if (compra.foto_ferramenta) {
        console.log('tem foto');
        // Log das ferramentas para depuração
        console.log('Ferramentas encontradas:', compra);
        const fotoBase64 = compra.foto_ferramenta.toString('base64');
        return {
          ...compra,
          foto_ferramenta: `data:image/jpeg;base64,${fotoBase64}`,
        };
      } else {
        // Se a foto for NULL, retorna uma imagem de placeholder
        // Log das ferramentas para depuração
        console.log('Ferramentas encontradas:', compra);
        const placeholderBase64 = getImageBase64(placeholderPath);
        fotoBase64 = placeholderBase64 ? `data:image/png;base64,${placeholderBase64}` : '';
        return {
          ...compra,
          foto_ferramenta: fotoBase64,
        };
      }

    });
    // Retorna os dados diretamente com as imagens convertidas para base64
    res.json(formattedCompras);
  } catch (error) {
    console.error('Erro ao buscar empréstimos:', error);
    if (error.code === 'ER_ACCESS_DENIED_ERROR') {
      res.status(403).json({ message: 'Acesso negado ao banco de dados' });
    } else {
      res.status(500).json({ message: 'Erro interno do servidor' });
    }
  }
});

// Rota de histórico (Vendas/Compra) Adm
app.get('/api/compras-adm', autenticarToken, async (req, res) => {
  console.log('GET /api/compras route called');
  try {
    // A consulta SQL agora inclui os JOINs para buscar os nomes e a foto da ferramenta
    const [compras] = await connection.promise().query(`
      SELECT 
        E.id_venda, 
        E.id_usuario, 
        U.nome AS nome_usuario,
        E.id_ferramenta,
        F.nome AS nome_ferramenta,
        F.foto AS foto_ferramenta,
        E.quantidade,
        E.valor_total,
        E.data_venda
      FROM Vendas E
      JOIN Usuarios U ON E.id_usuario = U.id_usuario
      JOIN Ferramentas F ON E.id_ferramenta = F.id_ferramenta
    `);

    // Caminho do placeholder (imagem padrão)
    const placeholderPath = path.join(__dirname, '..', '/src/images/produto-sem-imagem.png'); // Ajuste conforme a localização da imagem

    // Função para converter arquivo de imagem para Base64
    const getImageBase64 = (filePath) => {
      try {
        const image = fs.readFileSync(filePath); // Lê o arquivo da imagem
        return image.toString('base64'); // Converte o arquivo para base64
      } catch (error) {
        console.error('Erro ao ler imagem:', error);
        return null; // Retorna null se não conseguir ler a imagem
      }
    };

    // Formatando as datas no formato DD-MM-AAAA e convertendo as fotos
    const formattedCompras = compras.map(compra => {
      /*const formatDate = (date) => {
        const d = new Date(date);
        return `${d.getDate().toString().padStart(2, '0')}-${(d.getMonth() + 1).toString().padStart(2, '0')}-${d.getFullYear()}`;
      };*/

      // Verifica se a foto da ferramenta é nula ou indefinida
      if (compra.foto_ferramenta) {
        console.log('tem foto');
        // Log das ferramentas para depuração
        console.log('Ferramentas encontradas:', compra);
        const fotoBase64 = compra.foto_ferramenta.toString('base64');
        return {
          ...compra,
          foto_ferramenta: `data:image/jpeg;base64,${fotoBase64}`,
        };
      } else {
        // Se a foto for NULL, retorna uma imagem de placeholder
        // Log das ferramentas para depuração
        console.log('Ferramentas encontradas:', compra);
        const placeholderBase64 = getImageBase64(placeholderPath);
        fotoBase64 = placeholderBase64 ? `data:image/png;base64,${placeholderBase64}` : '';
        return {
          ...compra,
          foto_ferramenta: fotoBase64,
        };
      }

    });
    // Retorna os dados diretamente com as imagens convertidas para base64
    res.json(formattedCompras);
  } catch (error) {
    console.error('Erro ao buscar empréstimos:', error);
    if (error.code === 'ER_ACCESS_DENIED_ERROR') {
      res.status(403).json({ message: 'Acesso negado ao banco de dados' });
    } else {
      res.status(500).json({ message: 'Erro interno do servidor' });
    }
  }
});

// Rota de mostrar as ferramentas
app.get('/api/ferramentas', async (req, res) => {
  console.log('GET /api/ferramentas route called');
  try {
    // Consulta SQL para buscar todas as ferramentas
    const [ferramentas] = await connection.promise().query(`
      SELECT * FROM Ferramentas
    `);

    // Log das ferramentas para depuração
    console.log('Ferramentas encontradas:', ferramentas);

    // Função para converter arquivo de imagem para Base64
    const getImageBase64 = (filePath) => {
      try {
        const image = fs.readFileSync(filePath); // Lê o arquivo da imagem
        return image.toString('base64'); // Converte o arquivo para base64
      } catch (error) {
        console.error('Erro ao ler imagem:', error);
        return null; // Retorna null se não conseguir ler a imagem
      }
    };

    // Caminho do placeholder (imagem padrão)
    const placeholderPath = path.join(__dirname, '..', '/src/images/produto-sem-imagem.png');

    // Converter o campo 'foto' de Buffer para base64, tratando valores NULL
    const ferramentasComFotoBase64 = ferramentas.map(ferramenta => {
      // Verifica se a foto é nula ou indefinida
      if (ferramenta.foto) {
        // Converte o Buffer para base64 e cria a URL completa com o tipo de imagem
        const fotoBase64 = ferramenta.foto.toString('base64');
        return {
          ...ferramenta,
          id: ferramenta.id_ferramenta,
          foto: `data:image/jpeg;base64,${fotoBase64}`  // Ou 'image/png', dependendo do tipo de imagem
        };
      } else {
        // Se a foto for NULL, pode retornar um valor padrão ou uma imagem de placeholder
        const placeholderBase64 = getImageBase64(placeholderPath);
        return {
          ...ferramenta,
          id: ferramenta.id_ferramenta,
          foto: placeholderBase64 ? `data:image/png;base64,${placeholderBase64}` : ''  // Se não conseguir ler o placeholder, retorna vazio
        };
      }
    });

    // Retornar as ferramentas com a imagem em base64
    res.json(ferramentasComFotoBase64);
  } catch (error) {
    console.error('Erro ao buscar ferramentas:', error);
    res.status(500).json({ message: 'Erro interno do servidor' });
  }
});

// Rota para solicitar redefinição de senha
app.post('/api/esqueci-senha', (req, res) => {
  console.log('Rota /esqueci-senha acessada');
  console.log('Requisição recebida:', req.body.identifier);
  const email = req.body.identifier;
  //console.log(email);
  if (!email) {
    console.log('Email é obrigatório!');
    return res.status(400).json({ status: 'error', field: 'email', message: 'Email é obrigatório!' });
  }

  // Verificando se o email existe no banco de dados
  connection.query('SELECT id_usuario, nome FROM Usuarios WHERE email = ?', [email], (err, results) => {
    if (err) {
      console.error('Erro na consulta de email:', err);
      return res.status(500).json({ status: 'error', message: 'Erro ao verificar email' });
    }

    if (results.length === 0) {
      console.log('Usuário não encontrado');
      return res.status(404).json({ status: 'error', field: 'email', message: 'Usuário não encontrado' });
    }

    const usuario = results[0];

    // Gerar um token único (exemplo usando UUID)
    const resetToken = require('crypto').randomBytes(32).toString('hex');
    const tokenExpiration = new Date(Date.now() + 3600 * 1000); // 1 hora de validade

    const sendResetEmail = (email, resetLink) => {
      // Configuração do transporte (e-mail)
      const transporter = nodemailer.createTransport({
        service: 'gmail', // Ou outro serviço de e-mail
        auth: {
          user: 'seu_email', // Seu e-mail
          pass: 'sua_senha', // Sua senha ou OAuth2 para maior segurança
        },
      });

      // Configuração do e-mail
      const mailOptions = {
        from: 'seu_email', // Remetente
        to: email, // Destinatário
        subject: 'Redefinição de Senha',
        text: `Você solicitou a redefinição de sua senha. Clique no link abaixo para redefini-la:
        ${resetLink}
        
        Se você não solicitou a redefinição, por favor, ignore este e-mail.`,
      };

      // Enviar o e-mail
      transporter.sendMail(mailOptions, (error, info) => {
        console.log('Enviando e-mail de redefinição para:', email);
        console.log('Link de redefinição gerado:', resetLink);

        if (error) {
          console.log('Erro ao enviar e-mail de redefinição:', error);
          return res.status(500).json({
            status: 'error',
            message: 'Erro ao enviar e-mail de redefinição de senha',
          });
        } else {
          console.log('E-mail de redefinição enviado:', info.response);
        }
      });
    };

    // Salvando o token no banco de dados
    connection.query(
      'UPDATE Usuarios SET reset_token = ?, token_expiracao = ? WHERE id_usuario = ?',
      [resetToken, tokenExpiration, usuario.id_usuario],
      (err) => {
        if (err) {
          console.error('Erro ao salvar token no banco de dados:', err);
          return res.status(500).json({ status: 'error', message: 'Erro ao gerar token de redefinição' });
        }

        if (results.affectedRows === 0) {
          return res.status(404).json({ status: 'error', message: 'E-mail não encontrado' });
        }

        // Criar o link de redefinição
        const resetLink = `/api/reset-password?token=${encodeURIComponent(resetToken)}`;

        console.log('Token gerado com sucesso:', resetToken);

        // Enviar email (ou outro método) com o link de redefinição
        sendResetEmail(email, resetLink); // Função que você precisa implementar

        res.status(200).json({
          status: 'success',
          message: 'Link de redefinição de senha enviado para o email fornecido.',
        });
      }
    );
  });
});

// Rota para redefinir a senha
app.post('/api/redefinir-senha', (req, res) => {
  console.log('Rota /redefinir-senha acessada');
  const { token, novaSenha, confirmarSenha } = req.body;

  console.log(req.body);
  console.log(token);
  console.log(novaSenha);
  console.log(confirmarSenha);

  if (!token || !novaSenha || !confirmarSenha) {
    console.log('Todos os campos são obrigatórios!');
    return res.status(400).json({ status: 'error', field: 'all', message: 'Todos os campos são obrigatórios!' });
  }

  if (novaSenha !== confirmarSenha) {
    console.log('As senhas não coincidem');
    return res.status(400).json({ status: 'error', field: 'novaSenha', message: 'As senhas não coincidem!' });
  }

  // Verificando o token no banco de dados
  connection.query(
    'SELECT id_usuario, token_expiracao FROM Usuarios WHERE reset_token = ?',
    [token],
    (err, results) => {
      if (err) {
        console.error('Erro ao verificar token:', err);
        return res.status(500).json({ status: 'error', message: 'Erro ao verificar token' });
      }

      if (results.length === 0) {
        console.log('Token inválido ou expirado');
        return res.status(404).json({ status: 'error', field: 'token', message: 'Token inválido ou expirado!' });
      }

      const usuario = results[0];

      // Verificar se o token expirou
      if (new Date(usuario.token_expiracao) < new Date()) {
        console.log('Token expirado');
        return res.status(400).json({ status: 'error', field: 'token', message: 'Token expirado!' });
      }

      // Criptografar a nova senha
      bcrypt.hash(novaSenha, 10, (err, hashedPassword) => {
        if (err) {
          console.error('Erro ao criptografar a senha:', err);
          return res.status(500).json({ status: 'error', message: 'Erro ao processar nova senha' });
        }

        // Atualizar a senha no banco de dados e remover o token
        connection.query(
          'UPDATE Usuarios SET senha = ?, reset_token = NULL, token_expiracao = NULL WHERE id_usuario = ?',
          [hashedPassword, usuario.id_usuario],
          (err) => {
            if (err) {
              console.error('Erro ao atualizar a senha:', err);
              return res.status(500).json({ status: 'error', message: 'Erro ao atualizar senha' });
            }

            console.log('Senha atualizada com sucesso para o usuário:', usuario.id_usuario);

            res.status(200).json({
              status: 'success',
              message: 'Senha redefinida com sucesso!',
            });
          }
        );
      });
    }
  );
});

// Rota para buscar dados de uma ferramenta
app.get('/api/ferramenta/:id', async (req, res) => {
  console.log('GET /api/ferramenta/:id route called');
  const { id } = req.params; // Obtém o ID da ferramenta a partir da URL

  try {
    // Consulta SQL para buscar uma ferramenta específica pelo ID
    const [ferramenta] = await connection.promise().query(`
      SELECT 
        F.id_ferramenta, 
        F.nome, 
        F.foto, 
        F.estado, 
        F.preco, 
        F.categoria, 
        F.finalidade, 
        F.descricao,
        F.condicoes_uso,
        F.quantidade_total,
        F.qtd_max_emprestimo,
        F.especificacoes
      FROM Ferramentas F
      WHERE F.id_ferramenta = ?
    `, [id]);

    if (ferramenta.length === 0) {
      return res.status(404).json({ message: 'Ferramenta não encontrada.' });
    }

    // Log da ferramenta para depuração
    console.log('Ferramenta encontrada:', ferramenta);

    // Função para converter arquivo de imagem para Base64
    const getImageBase64 = (filePath) => {
      try {
        const image = fs.readFileSync(filePath); // Lê o arquivo da imagem
        return image.toString('base64'); // Converte o arquivo para base64
      } catch (error) {
        console.error('Erro ao ler imagem:', error);
        return null; // Retorna null se não conseguir ler a imagem
      }
    };

    // Caminho do placeholder (imagem padrão)
    const placeholderPath = path.join(__dirname, '..', '/src/images/produto-sem-imagem.png');

    // Verifica se a foto existe e converte para base64
    const fotoBase64 = ferramenta[0].foto
      ? `data:image/jpeg;base64,${ferramenta[0].foto.toString('base64')}`
      : getImageBase64(placeholderPath);

    // Retorna a ferramenta com a imagem em base64
    if (ferramenta[0].foto === null) {
      const placeholderBase64 = getImageBase64(placeholderPath);
      res.json({
        ...ferramenta[0],
        foto: placeholderBase64 ? `data:image/jpeg;base64,${placeholderBase64}` : '',
      });
    }
    else {
      res.json({
        ...ferramenta[0],
        foto: fotoBase64 || '', // Se não tiver imagem, retorna vazio
      });
    }
  } catch (error) {
    console.error('Erro ao buscar ferramenta:', error);
    res.status(500).json({ message: 'Erro interno do servidor' });
  }
});

app.put('/api/editferramenta/:id', autenticarToken, upload.single('foto'), (req, res) => {
  console.log('PUT /editferramenta/:id route called');
  const userNome = req.user.nome;
  const ferramentaId = req.params.id; // Obtém o ID da ferramenta
  console.log('Ferramenta ID:', ferramentaId);

  const foto = req.file; // Acessa o arquivo enviado
  const { nome, descricao, estado, preco, quantidade_total,
    finalidade, categoria, condicoes_uso, especificacoes, qtd_max_emprestimo } = req.body;

  console.log('Dados recebidos (req.body):', req.body);

  if (!nome || !estado || !preco || !quantidade_total || !finalidade || !categoria || !qtd_max_emprestimo || !descricao) {
    console.log('Preenche os campos obrigatórios!');
    return res.status(400).json({
      status: 'error',
      field: 'all',
      message: 'Preenche os campos obrigatórios!',
    });
  }

  // Valida se a ferramenta existe
  connection.query('SELECT * FROM Ferramentas WHERE id_ferramenta = ?', [ferramentaId], (err, results) => {
    if (err) {
      console.log('não achou o banco');
      return res.status(500).json({ message: 'Erro ao acessar o banco de dados', error: err });
    }

    if (results.length === 0) {
      console.log('não achou a peça');
      return res.status(404).json({ message: 'Ferramenta não encontrada' });
    }

    // Obtém a foto atual do banco de dados
    const ferramentaAtual = results[0];
    const fotoAtual = ferramentaAtual.foto; // Foto atual no banco

    // Atualiza os dados no banco
    const updateQuery = `
      UPDATE Ferramentas 
      SET nome = ?, descricao = ?, estado = ?, preco = ?, quantidade_total = ?, 
      finalidade = ?, categoria = ?, condicoes_uso = ?, foto = ?, especificacoes = ?, qtd_max_emprestimo = ?
      WHERE id_ferramenta = ?
    `;

    // Para campos obrigatórios, sempre use o novo valor
    const updateValues = [
      nome,
      descricao,
      estado,
      parseFloat(preco),
      parseInt(quantidade_total, 10),
      finalidade,
      categoria,
      condicoes_uso, // Campo opcional - pode ser null
      foto ? foto.buffer : fotoAtual,
      especificacoes, // Campo opcional - pode ser null
      parseInt(qtd_max_emprestimo, 10),
      ferramentaId,
    ];

    console.log(updateValues);
    connection.query(updateQuery, updateValues, (err, updateResults) => {
      if (err) {
        return res.status(500).json({ message: 'Erro ao atualizar a ferramenta', error: err });
      }
      const mensagem = `O Item '${nome}' foi editado por ${userNome}.`;

      connection.promise().query(
        'INSERT INTO HistoricoInventario (mensagem, tipo, id_relacionado) VALUES (?, ?, ?)',
        [
          mensagem,
          'edicao_ferramenta',
          ferramentaId, // ID do pedido relacionado
        ]
      );
      res.status(200).json({ message: 'Ferramenta atualizada com sucesso' });
    });
  });
});

// Rota DELETE para remover ferramenta
app.delete('/api/ferramenta/:id', autenticarToken, async (req, res) => {
  const { id } = req.params;
  const userNome = req.user.nome;

  try {
    const [nomeData] = await connection.promise().query(
      `SELECT nome FROM Ferramentas WHERE id_ferramenta = ?`,
      [id]
    );

    if (!nomeData.length) {
      return res.status(404).json({
        success: false,
        error: 'FERRAMENTA_NAO_ENCONTRADA',
        message: 'Ferramenta não encontrada.'
      });
    }

    const nome = nomeData[0].nome;

    // 1. Verificar se a ferramenta está em algum carrinho
    const [carrinhoItens] = await connection.promise().query(
      'SELECT COUNT(*) as count FROM Carrinho WHERE ferramenta_id = ?',
      [id]
    );

    if (carrinhoItens[0].count > 0) {
      return res.status(400).json({
        success: false,
        error: 'FERRAMENTA_EM_CARRINHO',
        message: 'Esta ferramenta não pode ser removida porque está no carrinho de um ou mais usuários.'
      });
    }

    // 2. Verificar se a ferramenta tem empréstimos NÃO devolvidos
    const [emprestimosNaoDevolvidos] = await connection.promise().query(
      `SELECT COUNT(*) as count FROM Emprestimos 
       WHERE id_ferramenta = ? AND status != 'devolvido'`,
      [id]
    );

    if (emprestimosNaoDevolvidos[0].count > 0) {
      return res.status(400).json({
        success: false,
        error: 'FERRAMENTA_EM_USO',
        message: 'Esta ferramenta não pode ser removida porque possui empréstimos ativos ou pendentes.'
      });
    }

    // 3. Se passar nas verificações, remover a ferramenta
    // Primeiro desativa as FKs para evitar erro com registros em Vendas
    await connection.promise().query('SET FOREIGN_KEY_CHECKS = 0');

    await connection.promise().query(
      'DELETE FROM Ferramentas WHERE id_ferramenta = ?',
      [id]
    );

    await connection.promise().query('SET FOREIGN_KEY_CHECKS = 1');

    // Registrar no histórico
    const mensagem = `Item '${nome}' foi removido do inventário por ${userNome}.`;
    await connection.promise().query(
      'INSERT INTO HistoricoInventario (mensagem, tipo, id_relacionado) VALUES (?, ?, ?)',
      [mensagem, 'remocao_ferramenta', id]
    );

    return res.status(200).json({
      success: true,
      message: 'Ferramenta removida com sucesso.'
    });

  } catch (error) {
    console.error('Erro ao remover ferramenta:', error);

    // Garantir que as FKs sejam reativadas em caso de erro
    await connection.promise().query('SET FOREIGN_KEY_CHECKS = 1');

    return res.status(500).json({
      success: false,
      error: 'ERRO_INTERNO',
      message: 'Ocorreu um erro ao tentar remover a ferramenta.'
    });
  }
});

// Rota para listar todos os itens do carrinho de um usuário
app.get('/api/carrinho/:usuarioId', async (req, res) => {
  const usuarioId = req.params.usuarioId;
  console.log('acesso ao carrinho');
  try {
    const [rows] = await connection.promise().query(`
      SELECT 
        C.id AS carrinho_id,
        C.usuario_id,
        C.ferramenta_id,
        F.nome AS nome_ferramenta,
        F.preco AS preco_ferramenta,
        F.foto,
        C.quantidade
      FROM Carrinho C
      JOIN Ferramentas F ON C.ferramenta_id = F.id_ferramenta
      WHERE C.usuario_id = ?
    `, [usuarioId]);

    // Função para converter arquivo de imagem para Base64
    const getImageBase64 = (filePath) => {
      try {
        const image = fs.readFileSync(filePath); // Lê o arquivo da imagem
        return image.toString('base64'); // Converte o arquivo para base64
      } catch (error) {
        console.error('Erro ao ler imagem:', error);
        return null; // Retorna null se não conseguir ler a imagem
      }
    };

    // Caminho do placeholder (imagem padrão)
    const placeholderPath = path.join(__dirname, '..', '/src/images/produto-sem-imagem.png');

    // Converter o campo 'foto' de Buffer para base64, tratando valores NULL
    const ferramentasComFotoBase64 = rows.map(ferramenta => {
      // Verifica se a foto é nula ou indefinida
      if (ferramenta.foto) {
        // Converte o Buffer para base64 e cria a URL completa com o tipo de imagem
        const fotoBase64 = ferramenta.foto.toString('base64');
        return {
          ...ferramenta,
          id: ferramenta.id_ferramenta,
          foto: `data:image/jpeg;base64,${fotoBase64}`  // Ou 'image/png', dependendo do tipo de imagem
        };
      } else {
        // Se a foto for NULL, pode retornar um valor padrão ou uma imagem de placeholder
        const placeholderBase64 = getImageBase64(placeholderPath);
        return {
          ...ferramenta,
          id: ferramenta.id_ferramenta,
          foto: placeholderBase64 ? `data:image/png;base64,${placeholderBase64}` : ''  // Se não conseguir ler o placeholder, retorna vazio
        };
      }
    });
    console.log(ferramentasComFotoBase64);
    res.json(ferramentasComFotoBase64);
  } catch (error) {
    console.error("Erro ao carregar o carrinho:", error);
    res.status(500).json({ message: 'Erro ao carregar o carrinho' });
  }
});

//Rota para adicionar itens ao carrinho
app.post('/api/addcarrinho', async (req, res) => {
  console.log("entrei no add carrinho!");
  const { usuario_id, ferramenta_id, quantidade } = req.body;
  console.log(req.body);
  try {
    // Modifique para aguardar a consulta e pegar o resultado corretamente
    connection.query(
      'INSERT INTO Carrinho (usuario_id, ferramenta_id, quantidade) VALUES (?, ?, ?)',
      [usuario_id, ferramenta_id, quantidade],
      (error, results) => {
        if (error) {
          console.error("Erro na consulta:", error);
          res.status(500).json({ message: 'Erro ao adicionar item ao carrinho' });
          return;
        }

        // Verifique o resultado retornado
        console.log('Resultado da inserção:', results);

        // A resposta da consulta geralmente está no objeto 'results', não diretamente em 'result'
        res.status(201).json({
          id: results.insertId, // Use results.insertId
          usuario_id,
          ferramenta_id,
          quantidade
        });
      }
    );
  } catch (error) {
    console.error("Erro no banco de dados:", error);
    res.status(500).json({ message: 'Erro ao adicionar item ao carrinho' });
  }
});

// Rota para remover um item do carrinho
app.delete('/api/carrinho/remover/:id', async (req, res) => {
  const { id } = req.params;
  try {
    connection.query('DELETE FROM Carrinho WHERE id = ?', [id]);
    res.status(200).json({ message: 'Item removido com sucesso' });
  } catch (error) {
    res.status(500).json({ message: 'Erro ao remover item do carrinho' });
  }
});

// Rota para atualizar a quantidade de um item no carrinho
app.put('/api/carrinho/quantidade/:id', async (req, res) => {
  const { id } = req.params;
  const { quantidade } = req.body;
  console.log('Dados recebidos:', req.body, req.params); // Para depuração
  try {
    connection.query('UPDATE Carrinho SET quantidade = ? WHERE id = ?', [quantidade, id]);
    console.log('Quantidade atualizada com sucesso!');
    res.status(200).json({ message: 'Quantidade atualizada com sucesso' });
  } catch (error) {
    res.status(500).json({ message: 'Erro ao atualizar a quantidade' });
  }
});

// Rota para obter a quantidade de itens no carrinho do usuário
app.get('/api/carrinho/qtd-itens/:usuarioId', async (req, res) => {
  const { usuarioId } = req.params;
  console.log('buscar qtd-itens');
  try {
    const [rows] = await connection.promise().query(
      `SELECT COUNT(id) AS qtd_itens FROM Carrinho WHERE usuario_id = ?`,
      [usuarioId]
    );

    const qtd_itens = rows[0]?.qtd_itens || 0; // Garante que qtd_itens sempre tenha um valor válido

    console.log(`Usuário ${usuarioId} tem ${qtd_itens} itens no carrinho.`);
    res.json({ qtd_itens }); // Retornando como JSON

  } catch (error) {
    console.error("Erro ao carregar a quantidade de itens:", error);
    res.status(500).json({ message: 'Erro ao carregar a quantidade de itens' });
  }
});

// Rota para buscar o saldo do usuário
app.get('/api/user/saldo/:userId', async (req, res) => {
  const { userId } = req.params;
  console.log('Buscar saldo do usuário:', userId);

  try {
    if (!userId) {
      return res.status(400).json({ message: 'ID do usuário não fornecido' });
    }

    // Busca o saldo do usuário no banco de dados
    const [rows] = await connection.promise().query('SELECT saldo FROM Usuarios WHERE id_usuario = ?', [userId]);

    if (rows.length === 0) {
      return res.status(404).json({ message: 'Usuário não encontrado' });
    }

    const saldo = rows[0].saldo;
    console.log('Saldo encontrado:', saldo);
    res.json({ saldo });
  } catch (error) {
    console.error('Erro ao buscar saldo do usuário:', error);
    res.status(500).json({ message: 'Erro interno do servidor' });
  }
});

// Rota de compra de itens
app.post('/api/comprar/:userId', autenticarToken, async (req, res) => {
  const { userId } = req.params;
  const userNome = req.user.nome;

  try {
    if (!userId) {
      return res.status(401).json({ message: 'Token inválido' });
    }

    const { total, carrinho } = req.body;

    // Busca o saldo atual do usuário
    const [user] = await connection.promise().query(
      'SELECT saldo FROM Usuarios WHERE id_usuario = ?',
      [userId]
    );

    if (user.length === 0) {
      return res.status(404).json({ message: 'Usuário não encontrado' });
    }

    const saldoAtual = parseFloat(user[0].saldo);

    // Verifica se o saldo é suficiente
    if (saldoAtual < total) {
      return res.status(400).json({ message: 'Saldo insuficiente' });
    }

    // Mapa para somar quantidades por ferramenta
    const quantidadePorFerramenta = new Map();
    for (const item of carrinho) {
      const ferramentaId = item.ferramenta_id;
      const quantidade = item.quantidade;
      const nome_ferramenta = item.nome_ferramenta;

      // Armazena o nome da ferramenta junto com a quantidade
      if (quantidadePorFerramenta.has(ferramentaId)) {
        // Se a ferramenta já existe no Map, atualiza a quantidade
        const existing = quantidadePorFerramenta.get(ferramentaId);
        existing.quantidade += quantidade;
      } else {
        // Se a ferramenta não existe no Map, adiciona com o nome e a quantidade
        quantidadePorFerramenta.set(ferramentaId, {
          quantidade: quantidade,
          nome_ferramenta: nome_ferramenta,
        });
      }
    }

    // Valida todas as quantidades antes de modificar o banco
    for (const [ferramentaId, quantidadeTotal] of quantidadePorFerramenta.entries()) {
      const [ferramenta] = await connection.promise().query(
        'SELECT quantidade_total FROM Ferramentas WHERE id_ferramenta = ?',
        [ferramentaId]
      );

      if (ferramenta.length === 0) {
        return res.status(404).json({ message: `Ferramenta com ID ${ferramentaId} não encontrada` });
      }

      const quantidadeDisponivel = ferramenta[0].quantidade_total;
      if (quantidadeTotal > quantidadeDisponivel) {
        return res.status(400).json({ message: `Quantidade maior que a disponível no stock!` });
      }
    }

    // Se chegou até aqui, pode prosseguir com a compra
    const novoSaldo = saldoAtual - total;
    await connection.promise().query(
      'UPDATE Usuarios SET saldo = ? WHERE id_usuario = ?',
      [novoSaldo, userId]
    );

    await connection.promise().query(
      'DELETE FROM Carrinho WHERE usuario_id = ?',
      [userId]
    );

    // Agora, ao iterar sobre o Map, você pode acessar o nome da ferramenta
    for (const [ferramentaId, dados] of quantidadePorFerramenta.entries()) {
      const quantidadeTotal = dados.quantidade;
      const nome_ferramenta = dados.nome_ferramenta;

      console.log(`Processando ferramenta: ${nome_ferramenta}, Quantidade: ${quantidadeTotal}`);

      // Valida a quantidade disponível
      const [ferramenta] = await connection.promise().query(
        'SELECT quantidade_total FROM Ferramentas WHERE id_ferramenta = ?',
        [ferramentaId]
      );

      if (ferramenta.length === 0) {
        return res.status(404).json({ message: `Ferramenta com ID ${ferramentaId} não encontrada` });
      }

      const quantidadeDisponivel = ferramenta[0].quantidade_total;
      if (quantidadeTotal > quantidadeDisponivel) {
        return res.status(400).json({ message: `Quantidade maior que a disponível no stock!` });
      }

      // Atualiza a quantidade no banco de dados
      await connection.promise().query(
        'UPDATE Ferramentas SET quantidade_total = quantidade_total - ? WHERE id_ferramenta = ?',
        [quantidadeTotal, ferramentaId]
      );

      // Insere a venda no banco
      const dataVenda = new Date();
      dataVenda.setHours(dataVenda.getHours() - 3); // Ajusta fuso horário para Brasil
      const dataVendaFormatada = dataVenda.toISOString().slice(0, 19).replace('T', ' ');

      const [results] = await connection.promise().query(
        'INSERT INTO Vendas (id_usuario, id_ferramenta, quantidade, valor_total, data_venda) VALUES (?, ?, ?, ?, ?)',
        [userId, ferramentaId, quantidadeTotal, total, dataVendaFormatada]
      );
      const id_relacionado = results.insertId; // ID do pedido criado

      const mensagemHistorico = `O item ${nome_ferramenta} foi comprado por ${userNome}.`;

      await connection.promise().query(
        'INSERT INTO HistoricoInventario (mensagem, tipo, id_relacionado, dados) VALUES (?, ?, ?, ?)',
        [mensagemHistorico, 'venda', id_relacionado, JSON.stringify({ id_ferramenta: ferramentaId })]
      );
    }

    // ✅ Agora a resposta é enviada apenas uma vez
    res.json({ novoSaldo: novoSaldo });

  } catch (error) {
    console.error('Erro ao finalizar a compra:', error);
    res.status(500).json({ message: 'Erro interno do servidor' });
  }
});

// Envia notif  de solicitacao de empréstimo
app.post('/api/send-notif-emprestimo', autenticarToken, async (req, res) => {
  const { usuario_id, nome_usuario, nome_ferramenta, ferramentaId, quantidade, dataFormatada } = req.body;

  try {
    // 1. Criar um pedido de empréstimo na tabela PedidosEmprestimo
    const [result] = await connection.promise().query(
      'INSERT INTO PedidosEmprestimo (id_usuario, id_ferramenta, quantidade, data_devolucao) VALUES (?, ?, ?, ?)',
      [usuario_id, ferramentaId, quantidade, dataFormatada]
    );

    const idPedido = result.insertId; // ID do pedido criado

    // 2. Obter todos os administradores
    const [admins] = await connection.promise().query('SELECT id_usuario FROM Usuarios WHERE tipo_usuario = ?', ['admin']);

    // 3. Criar notificações para os administradores
    const mensagemAdm = `O usuário ${nome_usuario} solicitou um empréstimo de ${quantidade} unidade(s) do item ${nome_ferramenta} com data de devolução para ${dataFormatada}.`;

    for (const admin of admins) {
      await connection.promise().query(
        'INSERT INTO Notificacoes (id_usuario, mensagem, tipo_notificacao, dados, id_relacionado) VALUES (?, ?, ?, ?, ?)',
        [
          admin.id_usuario,
          mensagemAdm,
          'emprestimo', // Tipo de notificação
          JSON.stringify({ id_ferramenta: ferramentaId, quantidade, dataFormatada, usuario_id }), // Dados adicionais
          idPedido, // ID do pedido relacionado
        ]
      );

      // 3.1. Buscar a inscrição (subscription) do usuário para enviar a notificação push
      const [usuario] = await connection.promise().query(
        'SELECT subscription FROM Usuarios WHERE id_usuario = ?',
        [admin.id_usuario]
      );

      if (usuario.length > 0 && usuario[0].subscription) {
        const subscription = typeof usuario[0].subscription === 'string'
          ? JSON.parse(usuario[0].subscription) // Se for string, faz o parse
          : usuario[0].subscription; // Se já for objeto, usa diretamente

        console.log('Subscription:', subscription);
        const title = 'Pedido de Empréstimo';
        // 3.2. Enviar notificação push
        try {
          await enviarNotificacaoPush(subscription, mensagemAdm, title);
          console.log(`Notificação push enviada para o usuário ${admin.nome}: ${mensagemAdm}`);
        } catch (error) {
          console.error(`Erro ao enviar notificação push para o usuário ${admin.nome}:`, error);
        }
      } else {
        console.log(`Usuário ${usuario_id} não possui inscrição para notificações push.`);
      }
    }

    // 4. Criar notificação para o usuário que solicitou o empréstimo

    const mensagemUsuario = `Sua solicitação de empréstimo de ${quantidade} unidade(s) do item ${nome_ferramenta} foi enviada com sucesso.`;

    await connection.promise().query(
      'INSERT INTO Notificacoes (id_usuario, mensagem, tipo_notificacao, dados, id_relacionado) VALUES (?, ?, ?, ?, ?)',
      [
        usuario_id,
        mensagemUsuario,
        'emprestimo', // Tipo de notificação
        JSON.stringify({ id_ferramenta: ferramentaId, quantidade, dataFormatada }), // Dados adicionais
        idPedido, // ID do pedido relacionado
      ]
    );



    // 5. Retornar resposta de sucesso
    res.status(200).json({ message: 'Pedido de empréstimo e notificações enviados com sucesso.' });
  } catch (error) {
    console.error('Erro ao processar o pedido de empréstimo:', error);
    res.status(500).json({ message: 'Erro ao processar o pedido de empréstimo.' });
  }
});

// Rota que retorna a qtd de notif não lidas
app.get('/api/notificacoes/nao-lidas/:usuarioId', autenticarToken, async (req, res) => {
  const { usuarioId } = req.params;

  try {
    // Conta o número de notificações não lidas
    const [result] = await connection.promise().query(
      'SELECT COUNT(*) AS count FROM Notificacoes WHERE id_usuario = ? AND lida = 0',
      [usuarioId]
    );

    const count = result[0].count || 0;
    res.status(200).json({ count });
  } catch (error) {
    console.error('Erro ao buscar notificações não lidas:', error);
    res.status(500).json({ message: 'Erro ao buscar notificações não lidas.' });
  }
});

// Rota que mostra todas as notificações do user
app.get('/api/notificacoes/:usuarioId', autenticarToken, async (req, res) => {
  const { usuarioId } = req.params;

  try {
    const [notificacoes] = await connection.promise().query(
      'SELECT * FROM Notificacoes WHERE id_usuario = ? ORDER BY data_envio DESC',
      [usuarioId]
    );
    console.log(notificacoes);
    res.status(200).json(notificacoes);
  } catch (error) {
    console.error('Erro ao buscar notificações:', error);
    res.status(500).json({ message: 'Erro ao buscar notificações.' });
  }
});

// Rota que retorna os detalhes de uma notif
app.get('/api/notificacoes/detalhes/:id', autenticarToken, async (req, res) => {
  const { id } = req.params;

  try {
    const [notificacao] = await connection.promise().query(
      'SELECT * FROM Notificacoes WHERE id_notificacao = ?',
      [id]
    );

    if (notificacao.length === 0) {
      return res.status(404).json({ message: 'Notificação não encontrada.' });
    }

    res.status(200).json(notificacao[0]);
  } catch (error) {
    console.error('Erro ao buscar detalhes da notificação:', error);
    res.status(500).json({ message: 'Erro ao buscar detalhes da notificação.' });
  }
});

// Rota que marca as notificacoes que foram lidas
app.put('/api/notificacoes/:id/marcar-lida', async (req, res) => {
  const { id } = req.params;
  console.log(id);
  try {
    await connection.promise().query('UPDATE Notificacoes SET lida = 1 WHERE id_notificacao = ?', [id]);
    console.log('marcada como lida');
    res.status(200).send({ message: 'Notificação marcada como lida' });
  } catch (error) {
    console.log('nao marcada como lida');
    res.status(500).send({ error: 'Erro ao atualizar notificação' });
  }
});

// Add notif de pedido de empréstimo que o adm aceito ou recusou
app.put('/api/notificacoes/emprestimo/:id/acao', async (req, res) => {
  const { id } = req.params;
  const { acao_tomada, quantidade, nome_ferramenta, dataFormatada, id_ferramenta, id_usuario, idPedido } = req.body;

  if (!acao_tomada || !['aceito', 'recusado'].includes(acao_tomada)) {
    return res.status(400).send({ error: 'Ação inválida' });
  }

  try {
    connection.query('UPDATE Notificacoes SET acao_tomada = ? WHERE id_notificacao = ?', [acao_tomada, id]);

    // 4. Criar notificação para o usuário que solicitou o empréstimo
    if (acao_tomada == 'aceito') {
      mensagemUsuario = `Sua solicitação de empréstimo de ${quantidade} unidade(s) do item ${nome_ferramenta} foi aceita.`;

    }
    else {
      mensagemUsuario = `Sua solicitação de empréstimo de ${quantidade} unidade(s) do item ${nome_ferramenta} foi recusada.`;
    }

    await connection.promise().query(
      'INSERT INTO Notificacoes (id_usuario, mensagem, acao_tomada, tipo_notificacao, dados, id_relacionado) VALUES (?, ?, ?, ?, ?,?)',
      [
        id_usuario,
        mensagemUsuario,
        acao_tomada,
        'emprestimo', // Tipo de notificação
        JSON.stringify({ id_ferramenta, quantidade, dataFormatada }), // Dados adicionais
        idPedido, // ID do pedido relacionado
      ]
    );

    connection.query('UPDATE PedidosEmprestimo SET status = ? WHERE id_notificacao = ?', [acao_tomada, idPedido]);

    // 5. Buscar a inscrição (subscription) do usuário para enviar a notificação push
    const [usuario] = await connection.promise().query(
      'SELECT subscription FROM Usuarios WHERE id_usuario = ?',
      [id_usuario]
    );

    if (usuario.length > 0 && usuario[0].subscription) {
      const subscription = typeof usuario[0].subscription === 'string'
        ? JSON.parse(usuario[0].subscription) // Se for string, faz o parse
        : usuario[0].subscription; // Se já for objeto, usa diretamente

      console.log('Subscription:', subscription);
      const title = 'Pedido de Empréstimo';
      // 6. Enviar notificação push
      try {
        await enviarNotificacaoPush(subscription, mensagemUsuario, title);
        console.log(`Notificação push enviada para o usuário ${id_usuario}: ${mensagemUsuario}`);
      } catch (error) {
        console.error(`Erro ao enviar notificação push para o usuário ${id_usuario}:`, error);
      }
    } else {
      console.log(`Usuário ${id_usuario} não possui inscrição para notificações push.`);
    }

    console.log(`Notificação marcada como ${acao_tomada}`);
    res.status(200).send({ message: `Notificação marcada como ${acao_tomada}` });
  } catch (error) {
    console.error('Erro ao atualizar a notificação:', error);
    res.status(500).send({ error: 'Erro ao atualizar a notificação' });
  }
});

// Add notificacoes de fundos
app.put('/api/notificacoes/fundos/:id/acao', async (req, res) => {
  const { id } = req.params;
  const { acao_tomada, valor, dataFormatada, id_usuario, idPedido } = req.body;

  if (!acao_tomada || !['aceito', 'recusado'].includes(acao_tomada)) {
    return res.status(400).send({ error: 'Ação inválida' });
  }

  try {
    connection
      .query('UPDATE Notificacoes SET acao_tomada = ? WHERE id_notificacao = ?', [acao_tomada, id]);

    // 4. Criar notificação para o usuário que solicitou o empréstimo
    if (acao_tomada == 'aceito') {
      mensagemUsuario = `O valor de R$ ${valor} foi adicionado ao seu saldo.`;
    }
    else {
      mensagemUsuario = `Seu crédito de R$ ${valor} foi recusado.`;
    }

    await connection.promise().query(
      'INSERT INTO Notificacoes (id_usuario, mensagem, acao_tomada, tipo_notificacao, dados, id_relacionado) VALUES (?, ?, ?, ?, ?,?)',
      [
        id_usuario,
        mensagemUsuario,
        acao_tomada,
        'fundos', // Tipo de notificação
        JSON.stringify({ valor, dataFormatada }), // Dados adicionais
        idPedido, // ID do pedido relacionado
      ]
    );

    connection
      .query('UPDATE PedidosFundos SET status = ? WHERE id_notificacao = ?', [acao_tomada, idPedido]);

    // 5. Buscar a inscrição (subscription) do usuário para enviar a notificação push
    const [usuario] = await connection.promise().query(
      'SELECT subscription FROM Usuarios WHERE id_usuario = ?',
      [id_usuario]
    );

    if (usuario.length > 0 && usuario[0].subscription) {
      const subscription = typeof usuario[0].subscription === 'string'
        ? JSON.parse(usuario[0].subscription) // Se for string, faz o parse
        : usuario[0].subscription; // Se já for objeto, usa diretamente

      console.log('Subscription:', subscription);
      const title = 'Status do Saldo';
      // 6. Enviar notificação push
      try {
        await enviarNotificacaoPush(subscription, mensagemUsuario, title);
        console.log(`Notificação push enviada para o usuário ${id_usuario}: ${mensagemUsuario}`);
      } catch (error) {
        console.error(`Erro ao enviar notificação push para o usuário ${id_usuario}:`, error);
      }
    } else {
      console.log(`Usuário ${id_usuario} não possui inscrição para notificações push.`);
    }

    console.log(`Notificação marcada como ${acao_tomada}`);
    res.status(200).send({ message: `Notificação marcada como ${acao_tomada}` });
  } catch (error) {
    console.error('Erro ao atualizar a notificação:', error);
    res.status(500).send({ error: 'Erro ao atualizar a notificação' });
  }
});

// Add o empréstimo
app.post('/api/emprestimos', async (req, res) => {
  const { id_usuario, id_ferramenta, data_emprestimo, data_devolucao, status,
    quantidade, nome_usuario, nome_ferramenta } = req.body;

  if (!id_usuario || !id_ferramenta || !data_emprestimo || !data_devolucao || !status || !quantidade) {
    return res.status(400).send({ error: 'Todos os campos são obrigatórios' });
  }

  try {
    console.log(data_emprestimo);
    const [results] = await connection
      .promise()
      .query('INSERT INTO Emprestimos (id_usuario, id_ferramenta, data_emprestimo, data_devolucao, status, quantidade) VALUES (?, ?, ?, ?, ?, ?)',
        [id_usuario, id_ferramenta, data_emprestimo, data_devolucao, status, quantidade]
      );
    await connection.promise().query(
      'UPDATE Ferramentas SET quantidade_total = quantidade_total - ? WHERE id_ferramenta = ?',
      [quantidade, id_ferramenta]
    );
    const id_relacionado = results.insertId; // ID do pedido criado

    const mensagemHistorico = `O item ${nome_ferramenta} foi emprestado por ${nome_usuario}.`;

    await connection.promise().query(
      'INSERT INTO HistoricoInventario (mensagem, tipo, id_relacionado, dados) VALUES (?, ?, ?, ?)',
      [mensagemHistorico, 'emprestimo', id_relacionado, JSON.stringify({ id_ferramenta })]
    );

    res.status(201).send({ message: 'Empréstimo registrado com sucesso' });
  } catch (error) {
    console.error('Erro ao registrar o empréstimo:', error);
    res.status(500).send({ error: 'Erro ao registrar o empréstimo' });
  }
});

// Add o pedido de empréstimo
app.put('/api/pedidos-emprestimo/:id', async (req, res) => {
  const { id } = req.params;
  const { status } = req.body; // Recebe o novo status do frontend

  // Verifica se o status é válido
  const statusPermitidos = ['aceito', 'recusado', 'cancelado'];
  if (!statusPermitidos.includes(status)) {
    return res.status(400).send({ error: 'Status inválido' });
  }

  try {
    await connection.promise().query(
      'UPDATE PedidosEmprestimo SET status = ? WHERE id_pedido = ?',
      [status, id]
    );

    console.log(`Pedido ${id} atualizado para '${status}'`);
    res.status(200).send({ message: `Pedido atualizado para '${status}'` });
  } catch (error) {
    console.error('Erro ao atualizar pedido:', error);
    res.status(500).send({ error: 'Erro ao atualizar o pedido' });
  }
});

// Add o pedido de fundos
app.put('/api/pedidos-fundos/:id', async (req, res) => {
  const { id } = req.params;
  const { status } = req.body; // Recebe o novo status do frontend

  // Verifica se o status é válido
  const statusPermitidos = ['aceito', 'recusado', 'cancelado'];
  if (!statusPermitidos.includes(status)) {
    return res.status(400).send({ error: 'Status inválido' });
  }

  try {
    await connection.promise().query(
      'UPDATE PedidosFundos SET status = ? WHERE id_pedido = ?',
      [status, id]
    );

    console.log(`Fundo ${id} atualizado para '${status}'`);
    res.status(200).send({ message: `Fundo atualizado para '${status}'` });
  } catch (error) {
    console.error('Erro ao atualizar pedido:', error);
    res.status(500).send({ error: 'Erro ao atualizar o pedido' });
  }
});

// Seleciona o pedido de empréstimo
app.get('/api/pedido-emprestado/:idPedido', async (req, res) => {
  const { idPedido } = req.params;

  try {
    const [rows] = await connection.promise().query(
      'SELECT * FROM PedidosEmprestimo WHERE id_pedido = ?',
      [idPedido]
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: 'Pedido não encontrado' });
    }

    res.status(200).json(rows[0]);
  } catch (error) {
    console.error('Erro ao buscar status do pedido:', error);
    res.status(500).json({ error: 'Erro interno no servidor' });
  }
});

// Seleciona o item emprestado
app.get('/api/loans/:id', async (req, res) => {
  const { id } = req.params;

  try {
    const [rows] = await connection.promise().query(
      'SELECT * FROM Emprestimos WHERE id_emprestimo = ?',
      [id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: 'Loan não encontrado' });
    }
    console.log(rows);

    res.status(200).json(rows[0]);
  } catch (error) {
    console.error('Erro ao buscar status do pedido:', error);
    res.status(500).json({ error: 'Erro interno no servidor' });
  }
});

// Rota que pega um pedido de fundos específico
app.get('/api/pedido-fundos/:idPedido', async (req, res) => {
  const { idPedido } = req.params;

  try {
    const [rows] = await connection.promise().query(
      'SELECT * FROM PedidosFundos WHERE id_pedido = ?',
      [idPedido]
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: 'Pedido não encontrado' });
    }
    res.status(200).json(rows[0]);
  } catch (error) {
    console.error('Erro ao buscar status do pedido:', error);
    res.status(500).json({ error: 'Erro interno no servidor' });
  }
});

// Rota que pega uma venda de itens específica
app.get('/api/venda/:idVenda', async (req, res) => {
  const { idVenda } = req.params;

  try {
    const [vendas] = await connection.promise().query(
      'SELECT * FROM Vendas WHERE id_venda = ?',
      [idVenda]
    );

    if (vendas.length === 0) {
      return res.status(404).json({ error: 'Pedido não encontrado' });
    }
    res.status(200).json(vendas[0]);
  } catch (error) {
    console.error('Erro ao buscar status do pedido:', error);
    res.status(500).json({ error: 'Erro interno no servidor' });
  }
});

// Rota que add fundos ao user
app.post('/api/add-fundos', async (req, res) => {
  const { id_usuario, valor, nome_usuario } = req.body;

  // Verifica se o valor é válido
  if (typeof valor !== 'number' || valor <= 0) {
    return res.status(400).json({ message: 'Valor inválido.' });
  }

  try {
    // Atualiza o saldo do usuário
    await connection.promise().query(
      'UPDATE Usuarios SET saldo = saldo + ? WHERE id_usuario = ?',
      [valor, id_usuario]
    );

    // Retorna uma resposta de sucesso
    res.status(200).json({ message: 'Saldo adicionado com sucesso.' });

    const mensagemHistorico = `Foi creditado ${valor} R$ ao usuario ${nome_usuario}.`;

    await connection.promise().query(
      'INSERT INTO HistoricoInventario (mensagem, tipo) VALUES (?, ?)',
      [mensagemHistorico, 'fundos']
    );
  } catch (error) {
    console.error('Erro ao adicionar saldo:', error);
    res.status(500).json({ message: 'Erro ao adicionar saldo.' });
  }
});

// Rota para atualizar dados do usuário
app.put('/api/user/update', autenticarToken, async (req, res) => {
  const { celular, email } = req.body; // Campos que podem ser atualizados
  const token = req.headers.authorization?.split(' ')[1]; // Token do usuário

  if (!token) {
    return res.status(401).json({ message: 'Token não fornecido' });
  }

  try {

    const userId = req.user.id;

    // Atualiza os dados no banco de dados
    const updateFields = [];
    const updateValues = [];

    if (celular) {
      updateFields.push('celular = ?');
      updateValues.push(celular);
    }
    if (email) {
      updateFields.push('email = ?');
      updateValues.push(email);
    }

    if (updateFields.length > 0) {
      updateValues.push(userId); // Adiciona o userId no final para o WHERE
      await connection.promise().query(
        `UPDATE Usuarios SET ${updateFields.join(', ')} WHERE id_usuario = ?`,
        updateValues
      );
    }

    res.status(200).json({ message: 'Dados atualizados com sucesso' });
  } catch (error) {
    console.error('Erro ao atualizar dados:', error);
    res.status(500).json({ message: 'Erro ao atualizar dados' });
  }
});

// Rota que confere se a senha do user está correta
app.post('/api/user/check-password', autenticarToken, async (req, res) => {
  const { currentPassword } = req.body;

  try {

    const userId = req.user.id;

    // Busca a senha do usuário
    const [user] = await connection.promise().query(
      'SELECT senha FROM Usuarios WHERE id_usuario = ?',
      [userId]
    );

    if (user.length === 0) {
      return res.status(404).json({ message: 'Usuário não encontrado' });
    }

    // Compara a senha fornecida com a senha armazenada
    const isValid = await bcrypt.compare(currentPassword, user[0].senha);
    res.status(200).json({ isValid });
  } catch (error) {
    console.error('Erro ao verificar senha:', error);
    res.status(500).json({ message: 'Erro ao verificar senha' });
  }
});

// Rota para o user trocar de senha
app.put('/api/user/update-password', autenticarToken, async (req, res) => {
  const { newPassword } = req.body;
  const token = req.headers.authorization?.split(' ')[1];

  if (!token) {
    return res.status(401).json({ message: 'Token não fornecido' });
  }

  try {

    const userId = req.user.id;

    // Gera o hash da nova senha
    const hashedPassword = await bcrypt.hash(newPassword, 10);

    // Atualiza a senha no banco de dados
    await connection.promise().query(
      'UPDATE Usuarios SET senha = ? WHERE id_usuario = ?',
      [hashedPassword, userId]
    );

    res.status(200).json({ message: 'Senha atualizada com sucesso' });
  } catch (error) {
    console.error('Erro ao atualizar senha:', error);
    res.status(500).json({ message: 'Erro ao atualizar senha' });
  }
});

// Rota para o user solicitar dinheiro
app.post('/api/solicitar-fundos', autenticarToken, async (req, res) => {
  const { valor, usuarioNome } = req.body;
  const id_usuario = req.user.id;

  try {
    // 1. Inserir o pedido na tabela PedidosFundos
    const [result] = await connection.promise().query(
      'INSERT INTO PedidosFundos (id_usuario, valor) VALUES (?, ?)',
      [id_usuario, valor]
    );

    const id_pedido = result.insertId; // ID do pedido criado

    // 2. Criar notificação para os administradores
    const mensagemAdm = `O usuário ${usuarioNome} solicitou uma adição de saldo de R$ ${valor.toFixed(2)}.`;

    // Buscar todos os administradores
    const [admins] = await connection.promise().query('SELECT id_usuario FROM Usuarios WHERE tipo_usuario = ?', ['admin']);

    // Criar notificações para cada admin
    for (const admin of admins) {
      await connection.promise().query(
        'INSERT INTO Notificacoes (id_usuario, mensagem, tipo_notificacao, dados, id_relacionado) VALUES (?, ?, ?, ?, ?)',
        [
          admin.id_usuario,
          mensagemAdm,
          'fundos',
          JSON.stringify({ valor: valor, usuario_id: id_usuario }),
          id_pedido
        ]
      );
      // 5. Buscar a inscrição (subscription) do usuário para enviar a notificação push
      const [usuario] = await connection.promise().query(
        'SELECT subscription FROM Usuarios WHERE id_usuario = ?',
        [admin.id_usuario]
      );

      if (usuario.length > 0 && usuario[0].subscription) {
        const subscription = typeof usuario[0].subscription === 'string'
          ? JSON.parse(usuario[0].subscription) // Se for string, faz o parse
          : usuario[0].subscription; // Se já for objeto, usa diretamente

        console.log('Subscription:', subscription);
        const title = 'Pedido de Saldo';
        // 6. Enviar notificação push
        try {
          await enviarNotificacaoPush(subscription, mensagemAdm, title);
          console.log(`Notificação push enviada para o usuário ${admin.nome}: ${mensagemAdm}`);
        } catch (error) {
          console.error(`Erro ao enviar notificação push para o usuário ${admin.nome}:`, error);
        }
      } else {
        console.log(`Usuário ${usuario_id} não possui inscrição para notificações push.`);
      }
    }

    // 3. Criar notificação para o usuário
    const mensagemUsuario = `Sua solicitação de adição de saldo de R$ ${valor.toFixed(2)} foi enviada com sucesso.`;
    await connection.promise().query(
      'INSERT INTO Notificacoes (id_usuario, mensagem, tipo_notificacao, dados, id_relacionado) VALUES (?, ?, ?, ?, ?)',
      [
        id_usuario,
        mensagemUsuario,
        'fundos',
        JSON.stringify({ valor: valor, id_pedido }),
        id_pedido
      ]
    );

    res.status(200).json({ message: 'Pedido de fundos e notificações enviados com sucesso.' });
  } catch (error) {
    console.error('Erro ao processar o pedido de fundos:', error);
    res.status(500).json({ message: 'Erro ao processar o pedido de fundos.' });
  }
});

// Rota para confirmar a devolução do item emprestado
app.put('/api/confirmar-devolucao/:id', async (req, res) => {
  const { id } = req.params;
  const { status, data_devolucao } = req.body; // Recebe o novo status do frontend

  try {
    await connection.promise().query(
      'UPDATE Emprestimos SET status = ?, data_devolucao = ? WHERE id_emprestimo = ?',
      [status, data_devolucao, id]
    );

    const [admins] = await connection.promise().query('SELECT id_usuario FROM Usuarios WHERE tipo_usuario = ?', ['admin']);

    const mensagemAdm = `Um item foi devolvido e aguarda avaliação.`;

    for (const admin of admins) {
      await connection.promise().query(
        'INSERT INTO Notificacoes (id_usuario, mensagem, tipo_notificacao) VALUES (?, ?, ?)',
        [
          admin.id_usuario,
          mensagemAdm,
          'devolucao',
        ]
      );
    }

    console.log(`Emprestimo ${id} atualizado para '${status}'`);
    res.status(200).send({ message: `Emprestimo atualizado para '${status}'` });
  } catch (error) {
    console.error('Erro ao atualizar pedido:', error);
    res.status(500).send({ error: 'Erro ao atualizar o pedido' });
  }
});

// Rota para avaliar o item devolvido
app.put('/api/avaliacao-dev/:id', autenticarToken, upload.single('foto'), async (req, res) => {
  const { id } = req.params;
  const { nome, estado, quantidade, observ, visto, qtdDanificado, id_ferramenta, nome_user, id_usuario } = req.body;
  const foto = req.file ? req.file.buffer : null;
  const userNome = req.user.nome;

  try {
    if (!estado || !observ || !visto) {
      console.log('Preenche todos os campos obrigatórios');
      return res.status(400).json({
        status: 'error',
        field: 'all',
        message: 'Todos os campos são obrigatórios',
      });
    }
    // Atualiza os dados na tabela Emprestimos
    await connection.promise().query(
      'UPDATE Emprestimos SET estado = ?, quantidade = ?, observ = ?, visto = ? WHERE id_emprestimo = ?',
      [estado, quantidade, observ, visto, id]
    );
    if (estado === 'Danificado' && foto !== null) {
      await connection.promise().query(
        'UPDATE Emprestimos SET foto = ? WHERE id_emprestimo = ?',
        [foto, id]
      );
    }

    const qtdDanificadoNum = parseInt(qtdDanificado, 10);
    const quantidadeNum = parseInt(quantidade, 10);

    // Se houver itens danificados, ajusta quantidade_total na tabela Ferramentas
    if (!isNaN(qtdDanificadoNum) && qtdDanificadoNum > 0) {
      const novaQuantidade = quantidadeNum - qtdDanificadoNum;

      if (novaQuantidade > 0) {
        await connection.promise().query(
          'UPDATE Ferramentas SET quantidade_total = quantidade_total + ? WHERE id_ferramenta = ?',
          [novaQuantidade, id_ferramenta]
        );
      }
    }

    // Enviar notificação para administradores
    const [admins] = await connection.promise().query(
      'SELECT id_usuario FROM Usuarios WHERE tipo_usuario = ?', ['admin']
    );

    const mensagemAdm = `O item ${nome} foi avaliado após devolução de ${nome_user}`;
    const mensagemUsuario = `O item ${nome} foi avaliado após sua devolução.`;

    for (const admin of admins) {
      await connection.promise().query(
        'INSERT INTO Notificacoes (id_usuario, mensagem, tipo_notificacao) VALUES (?, ?, ?)',
        [admin.id_usuario, mensagemAdm, 'avaliacao']
      );
    }
    await connection.promise().query(
      'INSERT INTO Notificacoes (id_usuario, mensagem, tipo_notificacao) VALUES (?, ?, ?)',
      [id_usuario, mensagemUsuario, 'avaliacao']
    );

    console.log(`Avaliação do empréstimo ${id} concluída com sucesso.`);
    res.status(200).send({ message: 'Avaliação de devolução salva com sucesso!' });

    const mensagemHistorico = `Item '${nome}' foi adicionado ao inventário por ${userNome}.`;

    connection.promise().query(
      'INSERT INTO HistoricoInventario (mensagem, tipo, id_relacionado) VALUES (?, ?, ?)',
      [mensagemHistorico, 'avaliacao_ferramenta', id_ferramenta]
    );
  } catch (error) {
    console.error('Erro ao processar a avaliação:', error);
    res.status(500).send({ error: 'Erro ao processar a avaliação' });
  }
});

// Rota para buscar um user específico
app.get('/api/get-user/:id', autenticarToken, async (req, res) => {
  const { id } = req.params;

  try {
    const [user] = await connection.promise().query(
      'SELECT nome, email, celular, matricula, data_cadastro, saldo FROM Usuarios WHERE id_usuario = ?',
      [id]
    );

    if (user.length === 0) {
      return res.status(404).json({ error: 'Usuario não encontrado' });
    }
    console.log(user);

    res.status(200).json(user[0]);
  } catch (error) {
    console.error('Erro ao buscar o usuario:', error);
    res.status(500).json({ error: 'Erro interno no servidor' });
  }
})

// Rota de mostrar os usuarios
app.get('/api/usuarios', async (req, res) => {
  console.log('GET /api/usuarios route called');
  try {
    // Consulta SQL para buscar todas as ferramentas
    const [usuarios] = await connection.promise().query(`
      SELECT 
        U.id_usuario, 
        U.nome, 
        U.foto, 
        U.email, 
        U.celular, 
        U.matricula,
        U.saldo
      FROM Usuarios U WHERE tipo_usuario = ?
    `, ['aluno']);

    // Log das ferramentas para depuração
    console.log('Usuarios encontrados:', usuarios);

    // Função para converter arquivo de imagem para Base64
    const getImageBase64 = (filePath) => {
      try {
        const image = fs.readFileSync(filePath); // Lê o arquivo da imagem
        return image.toString('base64'); // Converte o arquivo para base64
      } catch (error) {
        console.error('Erro ao ler imagem:', error);
        return null; // Retorna null se não conseguir ler a imagem
      }
    };

    // Caminho do placeholder (imagem padrão)
    const placeholderPath = path.join(__dirname, '..', '/src/images/produto-sem-imagem.png');

    // Converter o campo 'foto' de Buffer para base64, tratando valores NULL
    const usuariosComFotoBase64 = usuarios.map(usuario => {
      // Verifica se a foto é nula ou indefinida
      if (usuario.foto) {
        // Converte o Buffer para base64 e cria a URL completa com o tipo de imagem
        const fotoBase64 = usuario.foto.toString('base64');
        // Decodifica a string Base64 (se necessário)
        const decodedBase64 = Buffer.from(fotoBase64, 'base64').toString('utf8');
        return {
          ...usuario,
          id: usuario.id_usuario,
          foto: decodedBase64 // Ou 'image/png', dependendo do tipo de imagem
        };
      } else {
        // Se a foto for NULL, pode retornar um valor padrão ou uma imagem de placeholder
        const placeholderBase64 = getImageBase64(placeholderPath);
        return {
          ...usuario,
          id: usuario.id_usuario,
          foto: placeholderBase64 ? `data:image/png;base64,${placeholderBase64}` : ''  // Se não conseguir ler o placeholder, retorna vazio
        };
      }
    });

    // Retornar as ferramentas com a imagem em base64
    res.json(usuariosComFotoBase64);
  } catch (error) {
    console.error('Erro ao buscar ferramentas:', error);
    res.status(500).json({ message: 'Erro interno do servidor' });
  }
});

// Rota para bloquear um usuário
app.post('/api/bloqueios-user', async (req, res) => {
  const { usuario_id, multa, motivo, administrador_id } = req.body;

  if (!usuario_id || !administrador_id) {
    return res.status(400).json({ error: 'Campos obrigatórios faltando.' });
  }

  try {
    // Insere o registro de bloqueio no banco de dados
    const query = `
      INSERT INTO Bloqueios (usuario_id, bloqueado, motivo, administrador_id, data_bloqueio, multa)
      VALUES (?, true, ?, ?, ?, ?)
    `;
    const [result] = await connection.promise().query(query, [
      usuario_id,
      motivo,
      administrador_id,
      new Date(),
      multa,
    ]);

    const id_relacionado = result.insertId; // ID do pedido criado

    let mensagemUsuario = '';

    // 4. Criar notificação para o usuário que recebeu multa
    if (multa !== null) {
      mensagemUsuario = `Sua conta foi bloqueada pelo seguinte motivo '${motivo}' para o desbloqueio da sua conta
      o valor da multa que foi estabelecido sendo: ${multa} R$ deve ser pago.`;
    }
    else {
      mensagemUsuario = `Sua conta foi bloqueada por tempo indeterminado pelo seguinte motivo
      '${motivo}' para o desbloqueio entre em contato com um administrador do laboratório de hardware.`;
    }

    await connection.promise().query(
      'INSERT INTO Notificacoes (id_usuario, mensagem, tipo_notificacao, id_relacionado) VALUES (?, ?, ?, ?)',
      [
        usuario_id,
        mensagemUsuario,
        'bloqueio', // Tipo de notificação
        id_relacionado,
      ]
    );

    // 3.1. Buscar a inscrição (subscription) do usuário para enviar a notificação push
    const [usuario] = await connection.promise().query(
      'SELECT subscription FROM Usuarios WHERE id_usuario = ?',
      [usuario_id]
    );

    if (usuario.length > 0 && usuario[0].subscription) {
      const subscription = typeof usuario[0].subscription === 'string'
        ? JSON.parse(usuario[0].subscription) // Se for string, faz o parse
        : usuario[0].subscription; // Se já for objeto, usa diretamente

      console.log('Subscription:', subscription);
      const title = 'Bloqueio de Conta';
      // 3.2. Enviar notificação push
      try {
        await enviarNotificacaoPush(subscription, mensagemUsuario, title);
        console.log(`Notificação push enviada para o usuário ${usuario_id}: ${mensagemUsuario}`);
      } catch (error) {
        console.error(`Erro ao enviar notificação push para o usuário ${usuario_id}:`, error);
      }
    } else {
      console.log(`Usuário ${usuario_id} não possui inscrição para notificações push.`);
    }

    res.status(201).json({ message: 'Usuário bloqueado com sucesso.' });
  } catch (error) {
    console.error('Erro ao bloquear usuário:', error);
    res.status(500).json({ error: 'Erro ao bloquear usuário.' });
  }
});

// Rota para desbloquear um usuário
app.put('/api/usuario/:id/desbloquear', async (req, res) => {
  const { id } = req.params;

  if (!id) {
    return res.status(400).json({ error: 'ID do usuário é obrigatório.' });
  }

  try {
    // Registra a data de desbloqueio na tabela bloqueios
    const query = `
      UPDATE Bloqueios
      SET bloqueado = false, data_desbloqueio = ?, multa_paga = true
      WHERE usuario_id = ?
      ORDER BY data_bloqueio DESC
      LIMIT 1
    `;
    await connection.promise().execute(query, [new Date(), id]);

    // 4. Criar notificação para o usuário que recebeu multa

    let mensagemUsuario = `Sua conta foi desbloqueiada.`;

    await connection.promise().query(
      'INSERT INTO Notificacoes (id_usuario, mensagem, tipo_notificacao) VALUES (?, ?, ?)',
      [
        id,
        mensagemUsuario,
        'desbloqueio', // Tipo de notificação
      ]
    );

    // 3.1. Buscar a inscrição (subscription) do usuário para enviar a notificação push
    const [usuario] = await connection.promise().query(
      'SELECT subscription FROM Usuarios WHERE id_usuario = ?',
      [id]
    );

    if (usuario.length > 0 && usuario[0].subscription) {
      const subscription = typeof usuario[0].subscription === 'string'
        ? JSON.parse(usuario[0].subscription) // Se for string, faz o parse
        : usuario[0].subscription; // Se já for objeto, usa diretamente

      console.log('Subscription:', subscription);
      const title = 'Desbloqueio de Conta';
      // 3.2. Enviar notificação push
      try {
        await enviarNotificacaoPush(subscription, mensagemUsuario, title);
        console.log(`Notificação push enviada para o usuário ${id}: ${mensagemUsuario}`);
      } catch (error) {
        console.error(`Erro ao enviar notificação push para o usuário ${id}:`, error);
      }
    } else {
      console.log(`Usuário ${id} não possui inscrição para notificações push.`);
    }

    res.status(200).json({ message: 'Usuário desbloqueado com sucesso.' });
  } catch (error) {
    console.error('Erro ao desbloquear usuário:', error);
    res.status(500).json({ error: 'Erro ao desbloquear usuário.' });
  }
});

// Rota para verificar o status de bloqueio de um usuário
app.get('/api/usuario/:id/status-bloqueio', async (req, res) => {
  const { id } = req.params;

  if (!id) {
    return res.status(400).json({ error: 'ID do usuário é obrigatório.' });
  }

  try {
    // Consulta o último registro de bloqueio do usuário
    const query = `
      SELECT bloqueado
      FROM Bloqueios
      WHERE usuario_id = ?
      ORDER BY data_bloqueio DESC
      LIMIT 1
    `;
    const [result] = await connection.promise().execute(query, [id]);

    if (result.length > 0) {
      // Retorna o status de bloqueio (true ou false)
      return res.status(200).json({ bloqueado: result[0].bloqueado });
    }

    // Se não houver registros, o usuário não está bloqueado
    return res.status(200).json({ bloqueado: false });
  } catch (error) {
    console.error('Erro ao verificar status de bloqueio:', error);
    res.status(500).json({ error: 'Erro ao verificar status de bloqueio.' });
  }
});

// Rota para verificar o status de bloqueio de um usuário
app.get('/api/usuario/:id/status-multa', async (req, res) => {
  const { id } = req.params;

  if (!id) {
    return res.status(400).json({ error: 'ID do usuário é obrigatório.' });
  }

  try {
    // Consulta o último registro de bloqueio do usuário
    const query = `
      SELECT multa_paga
      FROM Bloqueios
      WHERE usuario_id = ?
      ORDER BY data_bloqueio DESC
      LIMIT 1
    `;
    const [result] = await connection.promise().execute(query, [id]);

    if (result.length > 0) {
      // Retorna o status de bloqueio (true ou false)
      return res.status(200).json({ multa_status: result[0].multa_paga });
    }

    // Se não houver registros, o usuário não está bloqueado
    return res.status(200).json({ multa_status: false });
  } catch (error) {
    console.error('Erro ao verificar status de bloqueio:', error);
    res.status(500).json({ error: 'Erro ao verificar status de bloqueio.' });
  }
});

// Rota para desbloquear um usuário
app.put('/api/bloqueios/:id/pagou', async (req, res) => {
  const { id } = req.params;
  const { id_notificacao, id_usuario } = req.body;

  if (!id) {
    return res.status(400).json({ error: 'ID do usuário é obrigatório.' });
  }

  try {
    // Consulta o saldo do usuário e o valor da multa
    const [usuario] = await connection.promise().query(
      'SELECT saldo FROM Usuarios WHERE id_usuario = ?',
      [id_usuario]
    );

    const [bloqueio] = await connection.promise().query(
      'SELECT multa FROM Bloqueios WHERE usuario_id = ? ORDER BY data_bloqueio DESC LIMIT 1',
      [id_usuario]
    );

    const saldoUsuario = usuario[0].saldo;
    const multa = bloqueio[0].multa;
    console.log('multa: ', multa);
    console.log('saldo: ', saldoUsuario);

    // Verifica se o saldo é suficiente para pagar a multa
    if (multa > saldoUsuario) {
      console.log('entrou multa mais alta');
      return res.status(400).json({ error: 'Saldo insuficiente para pagar a multa.' });
    }

    // Desconta a multa do saldo do usuário
    await connection.promise().query(
      'UPDATE Usuarios SET saldo = saldo - ? WHERE id_usuario = ?',
      [multa, id_usuario]
    );

    // Registra a data de desbloqueio na tabela bloqueios
    const query = `
      UPDATE Bloqueios
      SET bloqueado = false, data_desbloqueio = ?, multa_paga = true
      WHERE id = ?
      ORDER BY data_bloqueio DESC
      LIMIT 1
    `;
    await connection.promise().execute(query, [new Date(), id]);

    // Atualiza o status daquela notificação de bloqueio
    await connection.promise().query(
      'UPDATE Notificacoes SET acao_tomada = ? WHERE id_notificacao = ?',
      ['aceito', id_notificacao]);

    // Criar notificação para o usuário que foi desbloqueado
    const mensagemUsuario = 'Sua conta foi desbloqueada. Está livre novamente para solicitar empréstimo.';

    await connection.promise().query(
      'INSERT INTO Notificacoes (id_usuario, mensagem, tipo_notificacao) VALUES (?, ?, ?)',
      [
        id_usuario,
        mensagemUsuario,
        'desbloqueio', // Tipo de notificação
      ]
    );

    res.status(200).json({ message: 'Usuário desbloqueado com sucesso.' });
  } catch (error) {
    console.error('Erro ao desbloquear usuário:', error);
    res.status(500).json({ error: 'Erro ao desbloquear usuário.' });
  }
});

// Rota para enviar aviso
app.post('/api/usuario/aviso', autenticarToken, async (req, res) => {
  const { id_usuario, mensagem, email } = req.body;

  try {
    // Criar notificação para o usuário
    await connection.promise().query(
      'INSERT INTO Notificacoes (id_usuario, mensagem, tipo_notificacao) VALUES (?, ?, ?)',
      [id_usuario, mensagem, 'aviso']
    );

    // Enviar e-mail de aviso
    await sendMail(email, mensagem);

    res.status(200).json({ message: 'Aviso enviado com sucesso.' });
  } catch (error) {
    console.error('Erro ao enviar o aviso:', error);
    res.status(500).json({ message: 'Erro ao enviar o aviso.' });
  }
});

// Rota DELETE para remover usuario
app.delete('/api/usuario/:id', async (req, res) => {
  const { id } = req.params; // Obtém o ID da URL

  try {
    // 1. Desativa a verificação de FKs
    await connection.promise().query('SET FOREIGN_KEY_CHECKS = 0');

    // 2. Executa a exclusão do usuário
    const [result] = await connection.promise().query(
      'DELETE FROM Usuarios WHERE id_usuario = ?',
      [id]
    );

    // 3. Reativa a verificação de FKs
    await connection.promise().query('SET FOREIGN_KEY_CHECKS = 1');

    // Verifica se o usuário foi deletado
    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, error: 'Usuário não encontrado' });
    }

    res.status(200).json({ success: true, message: 'Usuário excluído' });
  } catch (error) {
    // Garante que as FKs sejam reativadas mesmo em caso de erro
    await connection.promise().query('SET FOREIGN_KEY_CHECKS = 1');
    res.status(500).json({ success: false, error: 'Erro ao excluir usuário' });
  }
});

// Rota de histórico dos usuários (Empréstimos)
app.get('/api/usuario/:id/emprestimos', async (req, res) => {
  console.log('GET /api/loans route called');
  const { id } = req.params;
  try {
    // A consulta SQL agora inclui os JOINs para buscar os nomes e a foto da ferramenta
    const [loans] = await connection.promise().query(`
      SELECT 
        E.id_emprestimo, 
        E.id_usuario, 
        U.nome AS nome_usuario,
        E.id_ferramenta,
        F.nome AS nome_ferramenta,
        F.foto AS foto_ferramenta,
        E.data_emprestimo,
        E.data_devolucao,
        E.status,
        E.estado,
        E.visto,
        E.observ,
        E.quantidade,
        E.foto AS foto_devolucao
      FROM Emprestimos E
      JOIN Usuarios U ON E.id_usuario = U.id_usuario
      JOIN Ferramentas F ON E.id_ferramenta = F.id_ferramenta
      WHERE E.id_usuario = ?
    `, [id]);

    // Caminho do placeholder (imagem padrão)
    const placeholderPath = path.join(__dirname, '..', '/src/images/produto-sem-imagem.png'); // Ajuste conforme a localização da imagem

    // Função para converter arquivo de imagem para Base64
    const getImageBase64 = (filePath) => {
      try {
        const image = fs.readFileSync(filePath); // Lê o arquivo da imagem
        return image.toString('base64'); // Converte o arquivo para base64
      } catch (error) {
        console.error('Erro ao ler imagem:', error);
        return null; // Retorna null se não conseguir ler a imagem
      }
    };

    // Formatando as datas no formato DD-MM-AAAA e convertendo as fotos
    const formattedLoans = loans.map(loan => {

      // Verifica se a foto da ferramenta é nula ou indefinida
      if (loan.foto_devolucao) {
        console.log('Ferramentas encontradas:', loan);
        const fotoBase64 = loan.foto_devolucao.toString('base64');
        return {
          ...loan,
          foto_ferramenta: `data:image/jpeg;base64,${fotoBase64}`,
        };
      }
      else if (loan.foto_ferramenta) {
        // Log das ferramentas para depuração
        console.log('Ferramentas encontradas:', loan);
        const fotoBase64 = loan.foto_ferramenta.toString('base64');
        return {
          ...loan,
          foto_ferramenta: `data:image/jpeg;base64,${fotoBase64}`,
        };
      } else {
        // Se a foto for NULL, retorna uma imagem de placeholder
        // Log das ferramentas para depuração
        console.log('Ferramentas encontradas:', loan);
        const placeholderBase64 = getImageBase64(placeholderPath);
        const fotoBase64 = placeholderBase64 ? `data:image/png;base64,${placeholderBase64}` : '';
        return {
          ...loan,
          foto_ferramenta: fotoBase64,
        };
      }

    });
    // Retorna os dados diretamente com as imagens convertidas para base64
    res.json(formattedLoans);
  } catch (error) {
    console.error('Erro ao buscar empréstimos:', error);
    if (error.code === 'ER_ACCESS_DENIED_ERROR') {
      res.status(403).json({ message: 'Acesso negado ao banco de dados' });
    } else {
      res.status(500).json({ message: 'Erro interno do servidor' });
    }
  }
});

// Rota de histórico (Vendas/Compra)
app.get('/api/usuario/:id/transacoes', async (req, res) => {
  console.log('GET /api/transacoes user route called');
  const { id } = req.params;
  try {
    // A consulta SQL agora inclui os JOINs para buscar os nomes e a foto da ferramenta
    const [compras] = await connection.promise().query(`
      SELECT 
        E.id_venda, 
        E.id_usuario, 
        U.nome AS nome_usuario,
        E.id_ferramenta,
        F.nome AS nome_ferramenta,
        F.foto AS foto_ferramenta,
        E.quantidade,
        E.valor_total,
        E.data_venda
      FROM Vendas E
      JOIN Usuarios U ON E.id_usuario = U.id_usuario
      JOIN Ferramentas F ON E.id_ferramenta = F.id_ferramenta
      WHERE E.id_usuario = ?
    `, [id]);

    // Caminho do placeholder (imagem padrão)
    const placeholderPath = path.join(__dirname, '..', '/src/images/produto-sem-imagem.png'); // Ajuste conforme a localização da imagem

    // Função para converter arquivo de imagem para Base64
    const getImageBase64 = (filePath) => {
      try {
        const image = fs.readFileSync(filePath); // Lê o arquivo da imagem
        return image.toString('base64'); // Converte o arquivo para base64
      } catch (error) {
        console.error('Erro ao ler imagem:', error);
        return null; // Retorna null se não conseguir ler a imagem
      }
    };

    // Formatando as datas no formato DD-MM-AAAA e convertendo as fotos
    const formattedCompras = compras.map(compra => {
      /*const formatDate = (date) => {
        const d = new Date(date);
        return `${d.getDate().toString().padStart(2, '0')}-${(d.getMonth() + 1).toString().padStart(2, '0')}-${d.getFullYear()}`;
      };*/

      // Verifica se a foto da ferramenta é nula ou indefinida
      if (compra.foto_ferramenta) {
        console.log('tem foto');
        // Log das ferramentas para depuração
        console.log('Ferramentas encontradas:', compra);
        const fotoBase64 = compra.foto_ferramenta.toString('base64');
        return {
          ...compra,
          foto_ferramenta: `data:image/jpeg;base64,${fotoBase64}`,
        };
      } else {
        // Se a foto for NULL, retorna uma imagem de placeholder
        // Log das ferramentas para depuração
        console.log('Ferramentas encontradas:', compra);
        const placeholderBase64 = getImageBase64(placeholderPath);
        const fotoBase64 = placeholderBase64 ? `data:image/png;base64,${placeholderBase64}` : '';
        return {
          ...compra,
          foto_ferramenta: fotoBase64,
        };
      }

    });
    // Retorna os dados diretamente com as imagens convertidas para base64
    res.json(formattedCompras);
  } catch (error) {
    console.error('Erro ao buscar empréstimos:', error);
    if (error.code === 'ER_ACCESS_DENIED_ERROR') {
      res.status(403).json({ message: 'Acesso negado ao banco de dados' });
    } else {
      res.status(500).json({ message: 'Erro interno do servidor' });
    }
  }
});

// Rota para todos os pedidos de saldo do user
app.get('/api/usuario/:id/solicitacoes-saldo', async (req, res) => {
  const { id } = req.params;
  try {
    const [rows] = await connection.promise().query(
      'SELECT * FROM PedidosFundos WHERE id_usuario = ?',
      [id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: 'Solicitações não encontradas' });
    }
    res.status(200).json(rows);
  } catch (error) {
    console.error('Erro ao buscar solicitações de fundo:', error);
    res.status(500).json({ error: 'Erro interno no servidor' });
  }
});

// Rota para todos os bloqueios do user
app.get('/api/usuario/:id/bloqueios', async (req, res) => {
  const { id } = req.params;
  try {
    const [rows] = await connection.promise().query(
      'SELECT * FROM Bloqueios WHERE usuario_id = ?',
      [id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: 'Bloqueios não encontrados' });
    }
    res.status(200).json(rows);
  } catch (error) {
    console.error('Erro ao buscar bloqueios:', error);
    res.status(500).json({ error: 'Erro interno no servidor' });
  }
});

app.get('/api/historico-inventario', autenticarToken, async (req, res) => {
  try {
    const [historico] = await connection.promise().query('SELECT * FROM HistoricoInventario ORDER BY data_envio DESC');
    console.log(historico);
    res.json(historico);
  } catch (error) {
    console.error('Erro ao buscar histórico de inventário:', error);
    res.status(500).json({ error: 'Erro ao buscar histórico de inventário' });
  }
});

// Rota que retorna os detalhes de uma notif
app.get('/api/historico-inventario/detalhes/:id', autenticarToken, async (req, res) => {
  const { id } = req.params;

  try {
    const [notificacao] = await connection.promise().query(
      'SELECT * FROM HistoricoInventario WHERE id = ?',
      [id]
    );

    if (notificacao.length === 0) {
      return res.status(404).json({ message: 'Notificação não encontrada.' });
    }

    res.status(200).json(notificacao[0]);
  } catch (error) {
    console.error('Erro ao buscar detalhes da notificação:', error);
    res.status(500).json({ message: 'Erro ao buscar detalhes da notificação.' });
  }
});

// Rota para obter os itens mais emprestados
app.get('/api/estatisticas/itens-mais-emprestados', async (req, res) => {
  try {
    const { ano, mes } = req.query;
    console.log('Ano:', ano, 'Mês:', mes);
    let whereClause = '';
    if (ano && mes) {
      whereClause = `WHERE YEAR(e.data_emprestimo) = ${ano} AND MONTH(e.data_emprestimo) = ${mes}`;
    }
    
    const query = `
      SELECT 
        f.nome AS nome_ferramenta, 
        SUM(e.quantidade) AS total_emprestimos
      FROM 
        Emprestimos e
      JOIN 
        Ferramentas f ON e.id_ferramenta = f.id_ferramenta
      ${whereClause}
      GROUP BY 
        f.nome
      ORDER BY 
        total_emprestimos DESC
      LIMIT 5;
    `;
    const [result] = await connection.promise().query(query);
    res.json(result);
  } catch (error) {
    console.error('Erro ao buscar itens mais emprestados:', error);
    res.status(500).json({ error: 'Erro interno do servidor' });
  }
});

// Rota para obter os itens mais vendidos
app.get('/api/estatisticas/itens-mais-vendidos', async (req, res) => {
  try {
    const { ano, mes } = req.query;
    
    let whereClause = '';
    if (ano && mes) {
      whereClause = `WHERE YEAR(v.data_venda) = ${ano} AND MONTH(v.data_venda) = ${mes}`;
    }
    
    const query = `
      SELECT 
        f.nome AS nome_ferramenta, 
        SUM(v.quantidade) AS total_vendas
      FROM 
        Vendas v
      JOIN 
        Ferramentas f ON v.id_ferramenta = f.id_ferramenta
      ${whereClause}
      GROUP BY 
        f.nome
      ORDER BY 
        total_vendas DESC
      LIMIT 5;
    `;
    const [result] = await connection.promise().query(query);
    res.json(result);
  } catch (error) {
    console.error('Erro ao buscar itens mais vendidos:', error);
    res.status(500).json({ error: 'Erro interno do servidor' });
  }
});

// Rotas para obter estatisticas
app.get('/api/estatisticas/total-mes', async (req, res) => {
  try {
    const { ano, mes } = req.query;
    
    let whereEmprestimos = '';
    let whereVendas = '';
    
    if (ano && mes) {
      whereEmprestimos = `WHERE YEAR(data_emprestimo) = ${ano} AND MONTH(data_emprestimo) = ${mes}`;
      whereVendas = `WHERE YEAR(data_venda) = ${ano} AND MONTH(data_venda) = ${mes}`;
    } else {
      // Padrão: mês atual
      whereEmprestimos = 'WHERE MONTH(data_emprestimo) = MONTH(CURRENT_DATE)';
      whereVendas = 'WHERE MONTH(data_venda) = MONTH(CURRENT_DATE)';
    }
    
    const [emprestimos] = await connection.promise().query(`
      SELECT 
        SUM(quantidade) AS total_emprestimos
      FROM 
        Emprestimos
      ${whereEmprestimos};
    `);
    
    const [vendas] = await connection.promise().query(`
      SELECT 
        SUM(quantidade) AS total_vendas
      FROM 
        Vendas
      ${whereVendas};
    `);
    
    res.json({
      total_emprestimos: emprestimos[0].total_emprestimos || 0,
      total_vendas: vendas[0].total_vendas || 0,
    });
  } catch (error) {
    console.error('Erro ao buscar totais do mês:', error);
    res.status(500).json({ error: 'Erro interno do servidor' });
  }
});

app.get('/api/estatisticas/itens-baixo-estoque', async (req, res) => {
  try {
    const query = `
      SELECT 
        nome, 
        quantidade_total
      FROM 
        Ferramentas
      WHERE 
        quantidade_total < 5;
    `;
    const [result] = await connection.promise().query(query);
    res.json(result);
  } catch (error) {
    console.error('Erro ao buscar itens com baixo estoque:', error);
    res.status(500).json({ error: 'Erro interno do servidor' });
  }
});

app.get('/api/estatisticas/clientes-mais-ativos', async (req, res) => {
  try {
    const query = `
      SELECT 
        u.nome AS nome_cliente, 
        (SELECT COUNT(*) FROM Emprestimos e WHERE e.id_usuario = u.id_usuario) AS total_emprestimos,
        (SELECT COUNT(*) FROM Vendas v WHERE v.id_usuario = u.id_usuario) AS total_vendas
      FROM 
        Usuarios u
      ORDER BY 
        (total_emprestimos + total_vendas) DESC
      LIMIT 5;
    `;
    const [result] = await connection.promise().query(query);
    console.log(result);
    res.json(result);
  } catch (error) {
    console.error('Erro ao buscar clientes mais ativos:', error);
    res.status(500).json({ error: 'Erro interno do servidor' });
  }
});

app.get('/api/estatisticas/receita-total', async (req, res) => {
  try {
    const { ano, mes } = req.query;
    
    let whereClause = "WHERE status = 'aceito'";
    if (ano && mes) {
      whereClause += ` AND YEAR(data_pedido) = ${ano} AND MONTH(data_pedido) = ${mes}`;
    } else {
      whereClause += ' AND MONTH(data_pedido) = MONTH(CURRENT_DATE)';
    }
    
    const query = `
      SELECT COALESCE(SUM(valor), 0) AS receita_total 
      FROM PedidosFundos 
      ${whereClause};
    `;
    const [result] = await connection.promise().query(query);
    res.json({ receita_total: result[0].receita_total || 0 });
  } catch (error) {
    console.error('Erro ao buscar receita total:', error);
    res.status(500).json({ error: 'Erro interno do servidor' });
  }
});

// Rotas para obter Gráficos
app.get('/api/estatisticas/frequencia-vendas-emprestimos', async (req, res) => {
  try {
    const { ano, mes } = req.query;
    
    let whereClauseVendas = '';
    let whereClauseEmprestimos = '';
    
    if (ano && mes) {
      whereClauseVendas = `WHERE YEAR(data_venda) = ${ano} AND MONTH(data_venda) = ${mes}`;
      whereClauseEmprestimos = `WHERE YEAR(data_emprestimo) = ${ano} AND MONTH(data_emprestimo) = ${mes}`;
    } else {
      whereClauseVendas = 'WHERE MONTH(data_venda) = MONTH(CURRENT_DATE)';
      whereClauseEmprestimos = 'WHERE MONTH(data_emprestimo) = MONTH(CURRENT_DATE)';
    }
    
    // Consulta para vendas
    const queryVendas = `
      SELECT 
        DATE_FORMAT(data_venda, '%Y-%m-%d') AS data, 
        SUM(quantidade) AS total_vendas
      FROM 
        Vendas
      ${whereClauseVendas}
      GROUP BY 
        DATE_FORMAT(data_venda, '%Y-%m-%d')
      ORDER BY 
        data;
    `;

    // Consulta para empréstimos
    const queryEmprestimos = `
      SELECT 
        DATE_FORMAT(data_emprestimo, '%Y-%m-%d') AS data, 
        SUM(quantidade) AS total_emprestimos
      FROM 
        Emprestimos
      ${whereClauseEmprestimos}
      GROUP BY 
        DATE_FORMAT(data_emprestimo, '%Y-%m-%d')
      ORDER BY 
        data;
    `;

    // Executar as consultas
    const [vendas] = await connection.promise().query(queryVendas);
    const [emprestimos] = await connection.promise().query(queryEmprestimos);

    // Combinar os resultados
    const resultados = {};

    // Adicionar vendas ao resultado
    vendas.forEach((item) => {
      resultados[item.data] = {
        data: item.data,
        total_vendas: Number(item.total_vendas),
        total_emprestimos: 0, // Inicializa empréstimos como 0
      };
    });

    // Adicionar empréstimos ao resultado
    emprestimos.forEach((item) => {
      if (resultados[item.data]) {
        resultados[item.data].total_emprestimos = Number(item.total_emprestimos);
      } else {
        resultados[item.data] = {
          data: item.data,
          total_vendas: 0, // Inicializa vendas como 0
          total_emprestimos: Number(item.total_emprestimos),
        };
      }
    });

    // Converter o objeto de resultados em um array
    const resultadoFinal = Object.values(resultados);

    // Ordenar por data
    resultadoFinal.sort((a, b) => new Date(a.data) - new Date(b.data));
    console.log(resultadoFinal);
    res.json(resultadoFinal);
  } catch (error) {
    console.error('Erro ao buscar frequência de vendas e empréstimos:', error);
    res.status(500).json({ error: 'Erro interno do servidor' });
  }
});

app.get('/api/estatisticas/vendas-emprestimos-por-categoria', async (req, res) => {
  try {
    const { ano, mes } = req.query;
    
    let whereClauseVendas = '';
    let whereClauseEmprestimos = '';
    
    if (ano && mes) {
      whereClauseVendas = `AND YEAR(v.data_venda) = ${ano} AND MONTH(v.data_venda) = ${mes}`;
      whereClauseEmprestimos = `AND YEAR(e.data_emprestimo) = ${ano} AND MONTH(e.data_emprestimo) = ${mes}`;
    } else {
      whereClauseVendas = 'AND MONTH(v.data_venda) = MONTH(CURRENT_DATE)';
      whereClauseEmprestimos = 'AND MONTH(e.data_emprestimo) = MONTH(CURRENT_DATE)';
    }
    
    // Consulta para vendas por categoria
    const queryVendas = `
      SELECT 
        f.categoria, 
        SUM(v.quantidade) AS total_vendas
      FROM 
        Vendas v
      JOIN 
        Ferramentas f ON v.id_ferramenta = f.id_ferramenta
      WHERE 1=1 ${whereClauseVendas}
      GROUP BY 
        f.categoria
      ORDER BY 
        total_vendas DESC;
    `;

    // Consulta para empréstimos por categoria
    const queryEmprestimos = `
      SELECT 
        f.categoria, 
        SUM(e.quantidade) AS total_emprestimos
      FROM 
        Emprestimos e
      JOIN 
        Ferramentas f ON e.id_ferramenta = f.id_ferramenta
      WHERE 1=1 ${whereClauseEmprestimos}
      GROUP BY 
        f.categoria
      ORDER BY 
        total_emprestimos DESC;
    `;

    // Executar as consultas
    const [vendas] = await connection.promise().query(queryVendas);
    const [emprestimos] = await connection.promise().query(queryEmprestimos);

    // Combinar os resultados
    const categorias = {};

    // Adicionar vendas ao resultado
    vendas.forEach((item) => {
      categorias[item.categoria] = {
        categoria: item.categoria,
        total_vendas: Number(item.total_vendas),
        total_emprestimos: 0, // Inicializa empréstimos como 0
      };
    });

    // Adicionar empréstimos ao resultado
    emprestimos.forEach((item) => {
      if (categorias[item.categoria]) {
        categorias[item.categoria].total_emprestimos = Number(item.total_emprestimos);
      } else {
        categorias[item.categoria] = {
          categoria: item.categoria,
          total_vendas: 0, // Inicializa vendas como 0
          total_emprestimos: Number(item.total_emprestimos),
        };
      }
    });

    // Converter o objeto de resultados em um array
    const resultadoFinal = Object.values(categorias);

    res.json(resultadoFinal);
  } catch (error) {
    console.error('Erro ao buscar vendas e empréstimos por categoria:', error);
    res.status(500).json({ error: 'Erro interno do servidor' });
  }
});

app.get('/api/estatisticas/receita-mensal', async (req, res) => {
  try {
    const query = `
      WITH ReceitaMensal AS (
        SELECT 
          DATE_FORMAT(data_pedido, '%Y-%m') AS mes,
          SUM(valor) AS receita
        FROM 
          PedidosFundos
        WHERE 
          status = 'aceito' AND data_pedido >= DATE_SUB(CURRENT_DATE, INTERVAL 12 MONTH)
        GROUP BY 
          DATE_FORMAT(data_pedido, '%Y-%m')
      )
      SELECT 
        mes,
        SUM(receita) AS receita_total
      FROM 
        ReceitaMensal
      GROUP BY 
        mes
      ORDER BY 
        mes;
    `;
    const [result] = await connection.promise().query(query);
    console.log("Resultado aqui " + result[0].receita_total);
    res.json(result);
  } catch (error) {
    console.error('Erro ao buscar receita mensal:', error);
    res.status(500).json({ error: 'Erro interno do servidor' });
  }
});

// Rota para buscar taxa empréstimo
app.get('/api/get-taxa-emprestimo', autenticarToken, async (req, res) => {

  try {
    const [taxa] = await connection.promise().query(
      'SELECT * FROM Taxas ORDER BY id DESC LIMIT 1'
    );

    if (taxa.length === 0) {
      return res.status(404).json({ error: 'Taxa não encontrada' });
    }
    console.log(taxa[0]);

    res.status(200).json(taxa[0]);
  } catch (error) {
    console.error('Erro ao buscar a taxa:', error);
    res.status(500).json({ error: 'Erro interno no servidor' });
  }
});

// Rota para mudar a taxa
app.post('/api/mudar-taxa', autenticarToken, async (req, res) => {
  const { novaTaxa } = req.body;
  try {

    await connection.promise().query(
      'INSERT INTO Taxas (valor) VALUE (?)',
      [
        novaTaxa
      ]
    );
    res.status(201).json({ message: 'Taxa mudada com sucesso.' });
  } catch (error) {
    console.error('Erro ao mudar taxa:', error);
    res.status(500).json({ error: 'Erro ao mudar taxa.' });
  }
});

// Verificar se a taxa de empréstimo está paga
app.get('/api/taxa-status/:userId', autenticarToken, async (req, res) => {
  const { userId } = req.params;

  try {
    // Busca o pagamento mais recente do usuário
    const [pagamento] = await connection.promise().query(
      `SELECT data_validade 
       FROM PagamentosTaxa 
       WHERE usuario_id = ? 
       ORDER BY data_validade DESC 
       LIMIT 1`,
      [userId]
    );

    if (pagamento.length === 0) {
      // Se não houver pagamentos, a taxa não está paga
      return res.status(200).json({
        taxaPaga: false,
        diasRestantes: 0,
      });
    }

    const dataValidade = new Date(pagamento[0].data_validade);
    const hoje = new Date();

    // Calcula a diferença em dias
    const diffTime = dataValidade.getTime() - hoje.getTime();
    const diasRestantes = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    // Retorna o status da taxa
    res.status(200).json({
      taxaPaga: diasRestantes > 0, // Taxa está paga se ainda estiver dentro do prazo
      diasRestantes: diasRestantes,
    });
  } catch (error) {
    console.error('Erro ao verificar status da taxa:', error);
    res.status(500).json({ error: 'Erro ao verificar status da taxa.' });
  }
});

// Rota de pagamento da taxa
app.put('/api/pagamento-taxa/:userId', autenticarToken, async (req, res) => {
  const { userId } = req.params;

  try {
    if (!userId) {
      return res.status(401).json({ message: 'Token inválido' });
    }

    const { total, taxa_id } = req.body;

    // Busca o saldo atual do usuário
    const [user] = await connection.promise().query(
      'SELECT saldo FROM Usuarios WHERE id_usuario = ?',
      [userId]
    );

    if (user.length === 0) {
      return res.status(404).json({ message: 'Usuário não encontrado' });
    }

    const saldoAtual = parseFloat(user[0].saldo);

    // Verifica se o saldo é suficiente
    if (saldoAtual < total) {
      return res.status(400).json({ message: 'Saldo insuficiente' });
    }

    // Atualiza o saldo do usuário
    const novoSaldo = saldoAtual - total;
    await connection.promise().query(
      'UPDATE Usuarios SET saldo = ? WHERE id_usuario = ?',
      [novoSaldo, userId]
    );

    // Insere o pagamento na tabela PagamentosTaxa
    const dataPagamento = new Date(); // Data atual
    const dataValidade = new Date(dataPagamento);
    dataValidade.setDate(dataValidade.getDate() + 30); // Adiciona 30 dias

    await connection.promise().query(
      `INSERT INTO PagamentosTaxa (usuario_id, taxa_id, data_pagamento, data_validade, valor_pago)
       VALUES (?, ?, ?, ?, ?)`,
      [userId, taxa_id, dataPagamento, dataValidade, total]
    );

    // Retorna o novo saldo e uma mensagem de sucesso
    res.status(200).json({
      message: 'Pagamento da taxa realizado com sucesso.',
      novoSaldo: novoSaldo,
    });

  } catch (error) {
    console.error('Erro ao processar o pagamento da taxa:', error);
    res.status(500).json({ message: 'Erro interno do servidor' });
  }
});

// Rota para verificar empréstimos próximos do prazo e atrasados (sem autenticação)
app.get('/verificar-emprestimos', async (req, res) => {
  try {
    // 1. Primeiro verificamos e atualizamos os empréstimos atrasados
    const [emprestimosAtrasados] = await connection.promise().query(`
      UPDATE Emprestimos
      SET status = 'Atrasado'
      WHERE data_devolucao < CURDATE() 
      AND status != 'Atrasado' 
      AND status != 'Devolvido';
    `);

    console.log(`${emprestimosAtrasados.affectedRows} empréstimos marcados como atrasados`);

    // 2. Agora buscamos empréstimos próximos do prazo (incluindo os que acabaram de ser marcados como atrasados)
    // JUNTO com as informações do usuário (incluindo email)
    const [emprestimos] = await connection.promise().query(`
      SELECT e.*, u.email, u.subscription 
      FROM Emprestimos e
      JOIN Usuarios u ON e.id_usuario = u.id_usuario
      WHERE (e.data_devolucao = CURDATE() -- Dia da devolução
         OR e.data_devolucao = DATE_ADD(CURDATE(), INTERVAL 1 DAY) -- 1 dia antes
         OR e.data_devolucao = DATE_ADD(CURDATE(), INTERVAL 2 DAY) -- 2 dias antes
         OR e.status = 'Atrasado') -- Incluir os atrasados
         AND e.status != 'Devolvido'; -- Ignorar empréstimos já devolvidos
    `);

    if (emprestimos.length === 0) {
      return res.status(200).json({ message: 'Nenhum empréstimo próximo do prazo' });
    }

    // Enviar notificações para cada empréstimo encontrado
    for (const emprestimo of emprestimos) {
      const diasRestantes = Math.floor(
        (new Date(emprestimo.data_devolucao) - new Date()) / (1000 * 60 * 60 * 24)
      );

      // Se for empréstimo atrasado, diasRestantes será negativo
      const mensagem = diasRestantes < 0
        ? `Empréstimo atrasado! Você está com ${Math.abs(diasRestantes)} dias de atraso.`
        : `Faltam ${diasRestantes} dias para a devolução do seu empréstimo.`;

      // Enviar email
      if (emprestimo.email) {
        await sendMail(
          emprestimo.email,
          diasRestantes < 0 ? 'Empréstimo Atrasado' : 'Lembrete de Empréstimo',
          mensagem
        );
      }

      // Enviar notificação push se o usuário tiver subscription
      if (emprestimo.subscription) {
        try {
          const subscription = JSON.parse(emprestimo.subscription);
          enviarNotificacao(
            emprestimo.id_usuario,
            diasRestantes,
            subscription,
            emprestimo.id_emprestimo
          );
        } catch (e) {
          console.error(`Erro na subscription do usuário ${emprestimo.id_usuario}:`, e);
        }
      }
    }

    res.status(200).json({
      message: 'Notificações enviadas com sucesso',
      totalNotificacoes: emprestimos.length,
      atrasadosAtualizados: emprestimosAtrasados.affectedRows
    });
  } catch (error) {
    console.error('Erro ao verificar empréstimos:', error);
    res.status(500).json({ error: 'Erro interno no servidor' });
  }
});

// Rota para verificar pedidos que passaram do prazo de 3 dias úteis
app.get('/verificar-pedidos', async (req, res) => {
  try {
    // Atualiza PedidosEmprestimo
    const [emprestimosAtualizados] = await connection.promise().query(`
      UPDATE PedidosEmprestimo
      SET status = 'recusado'
      WHERE CURDATE() > ADDIASUTEIS(data_pedido, 3)
      AND status NOT IN ('recusado', 'aceito');
    `);

    // Atualiza PedidosFundos
    const [fundosAtualizados] = await connection.promise().query(`
      UPDATE PedidosFundos
      SET status = 'recusado'
      WHERE CURDATE() > ADDIASUTEIS(data_pedido, 3)
      AND status NOT IN ('recusado', 'aceito');
    `);

    res.status(200).json({
      message: 'Pedidos de empréstimo e fundos verificados com sucesso',
      emprestimosAfetados: emprestimosAtualizados.affectedRows,
      fundosAfetados: fundosAtualizados.affectedRows
    });
  } catch (error) {
    console.error('Erro ao verificar pedidos:', error);
    res.status(500).json({ error: 'Erro interno no servidor' });
  }
});

// Rota para salvar a inscrição do usuário
app.post('/api/salvar-inscricao', autenticarToken, async (req, res) => {
  const { subscription } = req.body;

  if (!subscription) {
    return res.status(400).json({ error: 'Inscrição não fornecida.' });
  }

  try {
    // Aqui você pode salvar a inscrição no banco de dados
    // Exemplo: associar a inscrição ao usuário logado
    const usuarioId = req.user.id; // Supondo que o ID do usuário esteja no token JWT
    await connection.promise().query(
      'UPDATE Usuarios SET subscription = ? WHERE id_usuario = ?',
      [JSON.stringify(subscription), usuarioId]
    );

    res.status(200).json({ message: 'Inscrição salva com sucesso.' });
  } catch (error) {
    console.error('Erro ao salvar inscrição:', error);
    res.status(500).json({ error: 'Erro interno no servidor.' });
  }
});

// Rota para bloquear ferramenta
app.post('/api/bloqueios-ferramentas', autenticarToken, async (req, res) => {
  const { ferramenta_id, motivo, administrador_id, ferramenta_nome } = req.body;

  if (!ferramenta_id || !administrador_id) {
    return res.status(400).json({ error: 'Campos obrigatórios faltando.' });
  }

  try {
    // Insere o registro de bloqueio no banco de dados
    const query = `
      INSERT INTO Bloqueios (ferramenta_id, bloqueado, motivo, administrador_id, data_bloqueio)
      VALUES (?, true, ?, ?, ?)
    `;
    const [result] = await connection.promise().query(query, [
      ferramenta_id,
      motivo,
      administrador_id,
      new Date(),
    ]);

    await connection.promise().query(
      'UPDATE Ferramentas SET estado = ? WHERE id_ferramenta = ?',
      ['indisponivel', ferramenta_id]
    );

    const id_relacionado = result.insertId; // ID do pedido criado

    let mensagem = `A Ferramenta ${ferramenta_nome} foi bloqueada pelo seguinte motivo '${motivo}'.`;

    await connection.promise().query(
      'INSERT INTO HistoricoInventario (mensagem, tipo, id_relacionado) VALUES (?, ?, ?)',
      [
        mensagem,
        'bloqueio', // Tipo de notificação
        id_relacionado,
      ]
    );
    res.status(201).json({ message: 'Ferramenta bloqueada com sucesso.' });
  } catch (error) {
    console.error('Erro ao bloquear ferramenta:', error);
    res.status(500).json({ error: 'Erro ao bloquear ferramenta.' });
  }
});

// Rota para desbloquear um usuário
app.put('/api/ferramenta/:id/desbloquear', async (req, res) => {
  const { id } = req.params;

  if (!id) {
    return res.status(400).json({ error: 'ID da ferramenta é obrigatório.' });
  }

  try {
    // Registra a data de desbloqueio na tabela bloqueios
    const query = `
      UPDATE Bloqueios
      SET bloqueado = false, data_desbloqueio = ?, multa_paga = true
      WHERE ferramenta_id = ?
      ORDER BY data_bloqueio DESC
      LIMIT 1
    `;
    await connection.promise().execute(query, [new Date(), id]);

    await connection.promise().query(
      'UPDATE Ferramentas SET estado = ? WHERE id_ferramenta = ?',
      ['bom', id]
    );

    res.status(200).json({ message: 'Ferramenta desbloqueada com sucesso.' });
  } catch (error) {
    console.error('Erro ao desbloquear ferramenta:', error);
    res.status(500).json({ error: 'Erro ao desbloquear ferramenta.' });
  }
});

// Rota para verificar o status de bloqueio de uma ferramenta
app.get('/api/ferramenta/:id/status-bloqueio', async (req, res) => {
  const { id } = req.params;

  if (!id) {
    return res.status(400).json({ error: 'ID do usuário é obrigatório.' });
  }

  try {
    // Consulta o último registro de bloqueio do usuário
    const query = `
      SELECT bloqueado
      FROM Bloqueios
      WHERE ferramenta_id = ?
      ORDER BY data_bloqueio DESC
      LIMIT 1
    `;
    const [result] = await connection.promise().execute(query, [id]);

    if (result.length > 0) {
      // Retorna o status de bloqueio (true ou false)
      return res.status(200).json({ bloqueado: result[0].bloqueado });
    }

    // Se não houver registros, o usuário não está bloqueado
    return res.status(200).json({ bloqueado: false });
  } catch (error) {
    console.error('Erro ao verificar status de bloqueio:', error);
    res.status(500).json({ error: 'Erro ao verificar status de bloqueio.' });
  }
});

// Rota para obter vendas de uma ferramenta específica
app.get('/api/ferramenta/:id/vendas', async (req, res) => {
  try {
    const { id } = req.params;

    // Query para buscar vendas da ferramenta com informações do usuário
    const query = `
      SELECT 
        v.id_venda, 
        v.valor_total, 
        v.data_venda, 
        v.quantidade,
        u.id_usuario,
        u.nome as nome_usuario,
        u.foto as foto_usuario
      FROM Vendas v
      JOIN Usuarios u ON v.id_usuario = u.id_usuario
      WHERE v.id_ferramenta = ?
      ORDER BY v.data_venda DESC
    `;

    const [vendas] = await connection.promise().query(query, [id]);

    // Processar cada venda para formatar a foto do usuário
    const vendasFormatadas = await Promise.all(vendas.map(async (venda) => {
      let fotoUsuario = '';

      if (venda.foto_usuario) {
        const fotoBase64 = emp.venda_usuario.toString('base64');
        // Decodifica a string Base64 (se necessário)
        const decodedBase64 = Buffer.from(fotoBase64, 'base64').toString('utf8');
        fotoUsuario = decodedBase64;
      } else {
        const placeholderBase64 = getImageBase64(placeholderPath);
        fotoUsuario = `data:image/jpeg;base64,${placeholderBase64}`;
      }

      return {
        id_venda: venda.id_venda,
        valor_total: parseFloat(venda.valor_total),
        data_venda: venda.data_venda,
        quantidade: venda.quantidade,
        id_usuario: venda.id_usuario,
        nome_usuario: venda.nome_usuario,
        foto_usuario: fotoUsuario
      };
    }));

    res.json(vendasFormatadas);
  } catch (error) {
    console.error('Erro ao buscar vendas da ferramenta:', error);
    res.status(500).json({ error: 'Erro ao buscar vendas da ferramenta' });
  }
});

// routes/ferramentaRoutes.js (continuação)
app.get('/api/ferramenta/:id/emprestimos', async (req, res) => {
  try {
    const { id } = req.params;

    // Query para buscar empréstimos da ferramenta com informações do usuário
    const query = `
      SELECT 
        e.id_emprestimo,
        e.id_usuario,
        u.nome as nome_usuario,
        u.foto as foto_usuario,
        e.data_emprestimo,
        e.data_devolucao,
        e.status,
        e.estado,
        e.quantidade,
        e.visto,
        e.observ
      FROM Emprestimos e
      JOIN Usuarios u ON e.id_usuario = u.id_usuario
      WHERE e.id_ferramenta = ?
      ORDER BY e.data_emprestimo DESC
    `;

    const [emprestimos] = await connection.promise().query(query, [id]);

    // Função para converter arquivo de imagem para Base64
    const getImageBase64 = (filePath) => {
      try {
        const image = fs.readFileSync(filePath); // Lê o arquivo da imagem
        return image.toString('base64'); // Converte o arquivo para base64
      } catch (error) {
        console.error('Erro ao ler imagem:', error);
        return null; // Retorna null se não conseguir ler a imagem
      }
    };

    // Caminho do placeholder (imagem padrão)
    const placeholderPath = path.join(__dirname, '..', '/src/images/produto-sem-imagem.png');

    // Processar cada empréstimo para formatar a foto do usuário
    const emprestimosFormatados = await Promise.all(emprestimos.map(async (emp) => {
      let fotoUsuario = '';

      if (emp.foto_usuario) {
        const fotoBase64 = emp.foto_usuario.toString('base64');
        // Decodifica a string Base64 (se necessário)
        const decodedBase64 = Buffer.from(fotoBase64, 'base64').toString('utf8');
        fotoUsuario = decodedBase64;
      } else {
        const placeholderBase64 = getImageBase64(placeholderPath);
        fotoUsuario = `data:image/jpeg;base64,${placeholderBase64}`;
      }

      return {
        id_emprestimo: emp.id_emprestimo,
        id_usuario: emp.id_usuario,
        nome_usuario: emp.nome_usuario,
        foto_usuario: fotoUsuario,
        data_emprestimo: emp.data_emprestimo,
        data_devolucao: emp.data_devolucao,
        status: emp.status,
        estado: emp.estado,
        quantidade: emp.quantidade,
        visto: emp.visto,
        observ: emp.observ
      };
    }));

    res.json(emprestimosFormatados);
  } catch (error) {
    console.error('Erro ao buscar empréstimos da ferramenta:', error);
    res.status(500).json({ error: 'Erro ao buscar empréstimos da ferramenta' });
  }
});

// Rota para obter número de itens emprestados atualmente
app.get('/api/itens-emprestados', async (req, res) => {
  try {
    const [result] = await connection.promise().query(`
      SELECT COALESCE(SUM(quantidade), 0) AS total_itens 
      FROM Emprestimos 
      WHERE status IN ('Pendente', 'Atrasado')
    `);

    res.json({
      total_itens: result[0].total_itens,
      status: "success",
      message: "Total de itens pendentes, atrasados e emprestados obtido com sucesso"
    });
  } catch (error) {
    console.error('Erro ao buscar itens emprestados:', error);
    res.status(500).json({
      error: 'Erro interno do servidor',
      status: "error",
      details: error.message
    });
  }
});

// Rota para saber a quantidade de pedidos pendente
app.get('/api/pedidos-pendentes', async (req, res) => {
  try {
    // Busca pedidos pendentes em PedidosFundos
    const [fundosResult] = await connection.promise().query(`
      SELECT COUNT(*) AS total 
      FROM PedidosFundos 
      WHERE status = 'pendente'
    `);

    // Busca pedidos pendentes em PedidosEmprestimo
    const [emprestimoResult] = await connection.promise().query(`
      SELECT COUNT(*) AS total 
      FROM PedidosEmprestimo 
      WHERE status = 'pendente'
    `);

    const totalFundos = fundosResult[0].total || 0;
    const totalEmprestimo = emprestimoResult[0].total || 0;
    const totalGeral = totalFundos + totalEmprestimo;

    res.json({
      status: "success",
      total_geral: totalGeral,
      pedidos_fundos: totalFundos,
      pedidos_emprestimo: totalEmprestimo,
      message: "Contagem de pedidos pendentes obtida com sucesso"
    });

  } catch (error) {
    console.error('Erro ao buscar pedidos pendentes:', error);
    res.status(500).json({
      status: "error",
      error: 'Erro interno do servidor',
      details: error.message
    });
  }
});

//Rota para contar a quantidade de ferramentas e usuarios bloqueados
app.get('/api/bloqueios-ativos', async (req, res) => {
  try {
    const [result] = await connection.promise().query(`
      SELECT 
        COUNT(DISTINCT CASE WHEN b.bloqueado = 1 AND b.usuario_id IS NOT NULL THEN b.usuario_id END) AS usuarios_bloqueados,
        COUNT(DISTINCT CASE WHEN b.bloqueado = 1 AND b.ferramenta_id IS NOT NULL THEN b.ferramenta_id END) AS ferramentas_bloqueadas
      FROM (
        SELECT 
          usuario_id,
          ferramenta_id,
          bloqueado,
          ROW_NUMBER() OVER (PARTITION BY COALESCE(usuario_id, ferramenta_id) ORDER BY data_bloqueio DESC) as rn
        FROM Bloqueios
      ) b
      WHERE b.rn = 1 AND b.bloqueado = 1
    `);

    res.json({
      status: "success",
      total_usuarios_bloqueados: result[0].usuarios_bloqueados || 0,
      total_ferramentas_bloqueadas: result[0].ferramentas_bloqueadas || 0
    });

  } catch (error) {
    console.error('Erro ao buscar bloqueios ativos:', error);
    res.status(500).json({
      status: "error",
      error: 'Erro interno do servidor'
    });
  }
});

// Inicia o servidor
app.listen(port, () => {
  console.log('Servidor rodando na porta: ' + port);
});