import {
	IonButtons, IonContent, IonHeader, IonMenuButton, IonTitle, IonToolbar,
	IonIcon, IonButton, IonSplitPane, IonList, IonItem, IonLabel, IonSearchbar,
	IonAlert, IonCard, IonSelect, IonSelectOption, IonModal, IonInput,
	IonImg, IonSpinner, IonRow
} from '@ionic/react';
import { useState, useEffect } from 'react';
import axios from 'axios';
import MenuAdm from '../components/MenuAdm';
import LogoutButton from '../components/LogoutButton';
import NotificationIcon from '../components/NotificationIcon';
import { useHistory } from 'react-router-dom';
import {
	eyeOutline, lockClosedOutline, alertCircleOutline,
	lockOpenOutline, trashOutline, mailOutline
} from 'ionicons/icons';
import './GerenciaUser.css';
import 'react-toastify/dist/ReactToastify.css';
import { ToastContainer } from 'react-toastify';
import { toast } from 'react-toastify';

interface Usuario {
	id: string;
	nome: string;
	email: string;
	foto: string;
	matricula: string;
	bloqueado: boolean;
}

const GerenciaUser: React.FC = () => {
	const [usuarios, setUsuarios] = useState<Usuario[]>([]);
	const [searchTerm, setSearchTerm] = useState('');
	const [filtroStatus, setFiltroStatus] = useState<'todos' | 'bloqueados'>('todos');
	const [showAlert, setShowAlert] = useState<{
		show: boolean;
		tipoAcao?: 'bloquear' | 'excluir' | 'enviarLembrete';
		usuarioId?: string;
		motivo?: string;
		email?: string;
	}>({ show: false });
	const [currentTax, setCurrentTax] = useState<any>(); // Taxa atual (exemplo: 5%)
	const [showTaxModal, setShowTaxModal] = useState<boolean>(false); // Estado para controlar o modal da taxa
	const [newTax, setNewTax] = useState<number>(); // Estado para armazenar a nova taxa
	const history = useHistory();
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState<string | null>(null);

	const fetchUsuarios = async () => {
		try {
			setLoading(true);
			setError(null);
			const token = localStorage.getItem('token');
			if (!token) return;

			// Busca a lista de usuários
			const response = await axios.get('/api/usuarios');
			const usuariosComStatus = await Promise.all(
				response.data.map(async (usuario: Usuario) => {
					// Verifica o status de bloqueio de cada usuário
					const bloqueado = await verificarBloqueio(usuario.id);
					return { ...usuario, bloqueado };
				})
			);
			const response2 = await axios.get('/api/get-taxa-emprestimo', {
				headers: {
					Authorization: `Bearer ${token}`,
				},
			});
			setCurrentTax(response2.data.valor);
			setUsuarios(usuariosComStatus);
		} catch (error) {
			console.error('Erro ao buscar usuários:', error);
		} finally {
			setLoading(false);
		}
	};

	useEffect(() => {
		fetchUsuarios();
	}, []);

	const handleSearch = (e: any) => {
		setSearchTerm(e.target.value);
	};

	const handleBloquearUsuario = async (usuarioId: string, motivo: string, multa?: number) => {
		try {
			const token = localStorage.getItem('token');
			if (!token) return;

			// Busca o ID do administrador logado
			const response = await axios.get('/api/user', {
				headers: {
					Authorization: `Bearer ${token}`,
				},
			});
			const userId = response.data.id; // ID do administrador

			// Faz a requisição para bloquear o usuário
			await axios.post('/api/bloqueios-user', {
				usuario_id: usuarioId,
				bloqueado: true,
				motivo: motivo,
				administrador_id: userId,
				multa: multa || null,
			}, {
				headers: {
					Authorization: `Bearer ${token}`,
				},
			});

			// Atualiza o estado local
			setUsuarios(usuarios.map(usuario =>
				usuario.id === usuarioId ? { ...usuario, bloqueado: true } : usuario
			));
		} catch (error) {
			console.error('Erro ao bloquear usuário:', error);
		}
	};

	const handleDesbloquearUsuario = async (id: string) => {
		try {
			await axios.put(`/api/usuario/${id}/desbloquear`);
			setUsuarios(usuarios.map(usuario => usuario.id === id ? { ...usuario, bloqueado: false } : usuario));
		} catch (error) {
			console.error('Erro ao desbloquear usuário:', error);
		}
	};

	const verificarBloqueio = async (usuarioId: string) => {
		try {
			const token = localStorage.getItem('token');
			if (!token) throw new Error('Token não encontrado.');

			// Faz a requisição para verificar o status de bloqueio
			const response = await axios.get(`/api/usuario/${usuarioId}/status-bloqueio`, {
				headers: {
					Authorization: `Bearer ${token}`,
				},
			});

			// Retorna o status de bloqueio (true ou false)
			return response.data.bloqueado;
		} catch (error) {
			console.error('Erro ao verificar status de bloqueio:', error);
			throw error;
		}
	};


	// Função de exclusão atualizada
	const handleExcluirUsuario = async (usuarioId: string) => {
		try {
			const response = await axios.delete(`/api/usuario/${usuarioId}`, {
				headers: { Authorization: `Bearer ${localStorage.getItem("token")}` }
			});
			// Verifica se a exclusão foi bem-sucedida
			if (response.data.success) {
				toast.success('Usuário excluído com sucesso!');
				setUsuarios(prev => prev.filter(usuario => usuario.id !== usuarioId));
			} 
		} catch (error:any) {
			toast.error(error.response?.data?.error || 'Erro ao excluir usuário');
		}
	};

	const handleEnviarLembrete = async (usuarioId: string, email: string, mensagem: string) => {
		try {
			const token = localStorage.getItem('token');
			if (!token) return;

			// Faz a requisição para enviar o lembrete
			await axios.post('/api/usuario/aviso', {
				id_usuario: usuarioId,
				email: email,
				mensagem: mensagem,
			}, {
				headers: {
					Authorization: `Bearer ${token}`,
				},
			});
			alert('Lembrete enviado com sucesso!');
		} catch (error) {
			console.error('Erro ao enviar lembrete:', error);
			alert('Erro ao enviar lembrete.');
		}
	};

	const handleSaveNewTax = async () => {
		setCurrentTax(newTax); // Atualiza a taxa atual
		setShowTaxModal(false); // Fecha o modal
		// Aqui você pode adicionar a lógica para salvar a nova taxa no banco de dados
		try {
			const token = localStorage.getItem('token');
			if (!token) return;
			await axios.post('/api/mudar-taxa', // URL da rota
				{ novaTaxa: newTax }, // Corpo da requisição
				{
					headers: {
						Authorization: `Bearer ${token}`, // Headers
					},
				}
			);
		} catch (error) {
			console.error('Erro ao mudar taxa:', error);
		}
	};

	const usuariosFiltrados = usuarios
		.filter((usuario) => {
			if (filtroStatus === 'bloqueados' && !usuario.bloqueado) return false;

			if (searchTerm) {
				if (/^\d/.test(searchTerm)) {
					return usuario.matricula.includes(searchTerm);
				} else {
					return usuario.nome.toLowerCase().includes(searchTerm.toLowerCase());
				}
			}

			return true;
		})
		.sort((a, b) => a.nome.localeCompare(b.nome));

	return (
		<IonSplitPane contentId="main">
			<MenuAdm />
			<IonContent className="home-page-content">
				<IonHeader>
					<IonToolbar>
						<IonButtons slot="start">
							<IonMenuButton />
						</IonButtons>
						{/* Container scrollável para os botões */}
						<div className="buttons-scroll-container">
							<div className="horizontal-scroll">
								<IonTitle className="welcome-title">Gerenciar Usuários</IonTitle>
								<IonButtons slot="end" className="scrollable-buttons">
									<NotificationIcon />
									<LogoutButton />
								</IonButtons>
							</div>
						</div>
					</IonToolbar>
					<ToastContainer
						position="top-center"
						autoClose={5000}
						hideProgressBar={false}
						newestOnTop={false}
						closeOnClick
						rtl={false}
						pauseOnFocusLoss
						draggable
						pauseOnHover
						toastStyle={{
							fontSize: '16px',
							marginTop: '50px' // Ajuste para não sobrepor o header
						}}
					/>
				</IonHeader>
				<IonCard>
					<IonToolbar>
						<IonSearchbar
							placeholder="Pesquisar por nome ou matrícula"
							value={searchTerm}
							onIonChange={(e) => setSearchTerm(e.detail.value!)}
						/>
						<IonSelect
							value={filtroStatus}
							placeholder="Filtrar por status"
							onIonChange={(e) => setFiltroStatus(e.detail.value)}
						>
							<IonSelectOption value="todos">Todos</IonSelectOption>
							<IonSelectOption value="bloqueados">Bloqueados</IonSelectOption>
						</IonSelect>
						<IonButtons>
							<IonButton onClick={() => setShowTaxModal(true)}>
								Taxa Atual: {currentTax}R$
							</IonButton>
						</IonButtons>
					</IonToolbar>
					<IonRow style={{ alignItems: 'center', justifyContent: 'center' }}>
						{(loading || !usuarios) && (
							<div className="loading-overlay">
								<div className="loading-content">
									<IonSpinner name="crescent" />
									<p>Carregando itens...</p>
								</div>
							</div>
						)}

						{error && (
							<div className="error-overlay">
								<div className="error-content">
									<p>{error}</p>
									<IonButton
										onClick={fetchUsuarios}
										fill="solid"
										color="primary"
										className="retry-button"
									>
										Tentar novamente
									</IonButton>
								</div>
							</div>
						)}
						{/* Exibe mensagem quando não há ferramentas encontradas */}
						{!loading && !error && usuarios && usuarios.length === 0 && (
							<div className="empty-state">
								<IonIcon icon={alertCircleOutline} size="large" />
								<p>Nenhuma notificacao encontrada.</p>
								{searchTerm && (
									<IonButton
										onClick={() => setSearchTerm('')}
										fill="clear"
									>
										Limpar pesquisa
									</IonButton>
								)}
							</div>
						)}
					</IonRow>
						<IonList>
							{usuariosFiltrados.map((usuario) => (
								<IonItem key={usuario.id} className="usuario-item">
									{/* Conteúdo principal (imagem + info) */}
									<div className="usuario-content">
										<IonImg
											src={usuario.foto}
											alt={usuario.nome}
											className="imagem-ferramenta"
										/>

										<div className="usuario-info">
											<IonLabel>
												<h2>{usuario.nome}</h2>
												<p>{usuario.matricula}</p>
												<p>{usuario.bloqueado ? 'Bloqueado' : 'Ativo'}</p>
											</IonLabel>
										</div>
									</div>

									{/* Ações - ficarão abaixo em mobile */}
									<div className="usuario-actions">
										{/* Botão de Detalhes */}
										<IonButton
											fill="clear"
											onClick={() => history.push(`/detalhes-usuario/${usuario.id}`)}
										>
											<IonIcon icon={eyeOutline} slot="icon-only" />
										</IonButton>

										{/* Botão de Bloquear/Desbloquear */}
										{usuario.bloqueado ? (
											<IonButton
												fill="clear"
												onClick={() => handleDesbloquearUsuario(usuario.id)}
											>
												<IonIcon icon={lockOpenOutline} color="success" slot="icon-only" />
											</IonButton>
										) : (
											<IonButton
												fill="clear"
												onClick={() => setShowAlert({ show: true, tipoAcao: 'bloquear', usuarioId: usuario.id })}
											>
												<IonIcon icon={lockClosedOutline} color="warning" slot="icon-only" />
											</IonButton>
										)}

										{/* Botão de Excluir */}
										<IonButton
											fill="clear"
											onClick={() => setShowAlert({ show: true, tipoAcao: 'excluir', usuarioId: usuario.id })}
										>
											<IonIcon icon={trashOutline} color="danger" slot="icon-only" />
										</IonButton>

										{/* Botão de Enviar Lembrete */}
										<IonButton
											fill="clear"
											onClick={() => setShowAlert({
												show: true,
												tipoAcao: 'enviarLembrete',
												usuarioId: usuario.id,
												email: usuario.email
											})}
										>
											<IonIcon icon={mailOutline} style={{ color: 'cyan' }} slot="icon-only" />
										</IonButton>
									</div>
								</IonItem>
							))}
						</IonList>
				</IonCard>
				<IonAlert
					isOpen={showAlert.show}
					onDidDismiss={() => setShowAlert({ show: false })}
					header={
						showAlert.tipoAcao === 'bloquear' ? 'Bloquear Usuário' :
							showAlert.tipoAcao === 'excluir' ? 'Confirmar Exclusão' :
								'Enviar Aviso'
					}
					message={
						showAlert.tipoAcao === 'bloquear' ? 'Digite o motivo do bloqueio e o valor da multa:' :
							showAlert.tipoAcao === 'excluir' ? 'Deseja realmente excluir este usuário?' :
								'Digite a mensagem do aviso:'
					}
					inputs={
						showAlert.tipoAcao === 'bloquear' ? [
							{
								name: 'motivo',
								type: 'text',
								placeholder: 'Motivo do bloqueio',
							},
							{
								name: 'multa',
								type: 'number',
								placeholder: 'Multa (exemplo: 32,40) (opcional)',
								min: 0,
							},
						] :
							showAlert.tipoAcao === 'enviarLembrete' ? [
								{
									name: 'mensagem',
									type: 'text',
									placeholder: 'Mensagem do Aviso',
								},
							] : []
					}
					buttons={[
						{
							text: 'Cancelar',
							role: 'cancel',
							handler: () => {
								setShowAlert({ show: false });
							},
						},
						{
							text: 'Confirmar',
							handler: (data) => {
								if (showAlert.usuarioId) {
									if (showAlert.tipoAcao === 'bloquear') {
										handleBloquearUsuario(showAlert.usuarioId, data.motivo, data.multa);
									} else if (showAlert.tipoAcao === 'excluir') {
										handleExcluirUsuario(showAlert.usuarioId);
									} else if (showAlert.tipoAcao === 'enviarLembrete') {
										if (showAlert.email) {
											handleEnviarLembrete(showAlert.usuarioId, showAlert.email, data.mensagem);
										} else {
											console.error('Email do usuário não encontrado.');
											alert('Erro: Email do usuário não encontrado.');
										}
									}
								}
							},
						},
					]}
				/>
				{/* Modal para alterar a taxa */}
				<IonModal isOpen={showTaxModal} onDidDismiss={() => setShowTaxModal(false)} style={{ color: 'transparent' }}>
					<IonHeader>
						<IonToolbar>
							<IonTitle>Alterar Taxa de Empréstimo</IonTitle>
							<IonButtons slot="end">
								<IonButton onClick={() => setShowTaxModal(false)}>Fechar</IonButton>
							</IonButtons>
						</IonToolbar>
					</IonHeader>
					<IonContent>
						<IonItem>
							<IonLabel position="floating">Nova Taxa (R$)</IonLabel>
							<IonInput
								type="number"
								value={newTax}
								onIonChange={(e) => setNewTax(parseFloat(e.detail.value!))}
							/>
						</IonItem>
						<IonButton expand="full" onClick={handleSaveNewTax}>
							Salvar
						</IonButton>
					</IonContent>
				</IonModal>
			</IonContent>
		</IonSplitPane>
	);
};

export default GerenciaUser;