import {
	IonButtons, IonContent, IonHeader, IonMenuButton,
	IonTitle, IonToolbar, IonSplitPane, IonGrid,
	IonRow, IonCol, IonCard, IonCardHeader, IonAccordionGroup,
	IonCardSubtitle, IonCardTitle, IonCardContent,
	IonAccordion, IonButton, IonIcon, IonList, IonItem, IonLabel, IonText
} from '@ionic/react';
import { useParams } from 'react-router';
import { arrowForward, calendarOutline, cashOutline, clipboardOutline, handLeftOutline, timeOutline, warningOutline } from 'ionicons/icons';
import './HomePage.css';
import Menu from '../components/Menu';
import LogoutButton from '../components/LogoutButton';
import CartButton from '../components/CardButton';
import SaldoIcon from '../components/SaldoIcon';
import NotificationIcon from '../components/NotificationIcon';
import TaxaStatus from '../components/TaxaStatus';
import BlockedStatus from '../components/BlockedStatus';

const ComoFunciona: React.FC = () => {
	const { name } = useParams<{ name: string; }>();

	return (
		<IonSplitPane contentId="main">
			<Menu />
			<IonContent className="home-page-content">
				<IonHeader>
					<IonToolbar>
						<IonButtons slot="start">
							<IonMenuButton />
						</IonButtons>
						<div className="buttons-scroll-container">
							<div className="horizontal-scroll">
								<IonTitle className="welcome-title">Como Funciona</IonTitle>
								<IonButtons slot="end" className="scrollable-buttons">
									<BlockedStatus />
									<TaxaStatus />
									<NotificationIcon />
									<SaldoIcon />
									<CartButton />
									<LogoutButton />
								</IonButtons>
							</div>
						</div>
					</IonToolbar>
				</IonHeader>

				{/* Conteúdo Principal */}
				<div className="main-content">
					{/* Seção de Introdução */}
					<IonGrid className="info-section">
						<IonRow>
							<IonCol size="12">
								<h1 className="section-title">Como Funciona Nosso Sistema</h1>
							</IonCol>
						</IonRow>
						<IonRow className="ion-justify-content-center">
							<IonCol size="12" sizeMd="8" className="ion-text-center">
								<IonText color="medium">
									<p>Conheça as regras e procedimentos para empréstimo e compra de ferramentas e componentes em nosso laboratório.</p>
								</IonText>
							</IonCol>
						</IonRow>
					</IonGrid>

					{/* Seção de Regras */}
					<IonGrid className="rules-section">
						<IonRow>
							<IonCol size="12" sizeMd="6">
								<IonCard className="rule-card">
									<IonCardHeader>
										<IonIcon icon={handLeftOutline} className="rule-icon" />
										<IonCardTitle>Empréstimos</IonCardTitle>
									</IonCardHeader>
									<IonCardContent>
										<IonList lines="none">
											<IonItem>
												<IonIcon icon={calendarOutline} slot="start" />
												<IonLabel>Prazo máximo: 14 dias</IonLabel>
											</IonItem>
											<IonItem>
												<IonIcon icon={warningOutline} slot="start" />
												<IonLabel>Multa por atraso: R$5/dia</IonLabel>
											</IonItem>
											<IonItem>
												<IonIcon icon={clipboardOutline} slot="start" />
												<IonLabel>Termo de responsabilidade obrigatório</IonLabel>
											</IonItem>
										</IonList>
									</IonCardContent>
								</IonCard>
							</IonCol>

							<IonCol size="12" sizeMd="6">
								<IonCard className="rule-card">
									<IonCardHeader>
										<IonIcon icon={cashOutline} className="rule-icon" />
										<IonCardTitle>Compras</IonCardTitle>
									</IonCardHeader>
									<IonCardContent>
										<IonList lines="none">
											<IonItem>
												<IonIcon icon={timeOutline} slot="start" />
												<IonLabel>Entrega em até 3 dias úteis</IonLabel>
											</IonItem>
											<IonItem>
												<IonIcon icon={warningOutline} slot="start" />
												<IonLabel>Sem devolução após 7 dias</IonLabel>
											</IonItem>
											<IonItem>
												<IonIcon icon={clipboardOutline} slot="start" />
												<IonLabel>Nota fiscal incluída</IonLabel>
											</IonItem>
										</IonList>
									</IonCardContent>
								</IonCard>
							</IonCol>
						</IonRow>
					</IonGrid>

					{/* Seção de Dicas */}
					<IonGrid className="tips-section">
						<IonRow>
							<IonCol size="12">
								<h2 className="section-title">Dicas Importantes</h2>
							</IonCol>
						</IonRow>
						<IonRow>
							<IonCol size="12" sizeMd="4">
								<IonCard className="tip-card">
									<IonCardHeader>
										<IonCardSubtitle>Dica #1</IonCardSubtitle>
										<IonCardTitle>Verifique Disponibilidade</IonCardTitle>
									</IonCardHeader>
									<IonCardContent>
										Antes de vir ao laboratório, consulte nosso sistema online para confirmar se o item desejado está disponível.
									</IonCardContent>
								</IonCard>
							</IonCol>
							<IonCol size="12" sizeMd="4">
								<IonCard className="tip-card">
									<IonCardHeader>
										<IonCardSubtitle>Dica #2</IonCardSubtitle>
										<IonCardTitle>Planeje Seu Projeto</IonCardTitle>
									</IonCardHeader>
									<IonCardContent>
										Faça uma lista completa dos componentes necessários para evitar múltiplos empréstimos.
									</IonCardContent>
								</IonCard>
							</IonCol>
							<IonCol size="12" sizeMd="4">
								<IonCard className="tip-card">
									<IonCardHeader>
										<IonCardSubtitle>Dica #3</IonCardSubtitle>
										<IonCardTitle>Cuidado com os Materiais</IonCardTitle>
									</IonCardHeader>
									<IonCardContent>
										Equipamentos danificados por uso inadequado terão custos de reparo cobrados do usuário.
									</IonCardContent>
								</IonCard>
							</IonCol>
						</IonRow>
					</IonGrid>

					{/* Seção de FAQ */}
					<IonGrid className="faq-section">
						<IonRow>
							<IonCol size="12">
								<h2 className="section-title">Perguntas Frequentes</h2>
							</IonCol>
						</IonRow>
						<IonRow>
							<IonCol size="12">
								<IonCard>
									<IonAccordionGroup>
										<IonAccordion value="pergunta1">
											<IonItem slot="header">
												<IonLabel style={{ color: '#e7e7e7' }}>Devo pagar para poder emprestar?</IonLabel>
											</IonItem>
											<IonCardContent slot="content">
												Sim, o sitema cobra uma taxa mensal para poder emprestar.
											</IonCardContent>
										</IonAccordion>
									</IonAccordionGroup>
								</IonCard>
								<IonCard>
									<IonAccordionGroup>
										<IonAccordion value="pergunta1">
											<IonItem slot="header">
												<IonLabel style={{ color: '#e7e7e7' }}>Posso renovar um empréstimo?</IonLabel>
											</IonItem>
											<IonCardContent slot="content">
												Não, mas após análise de devolução poderá emprestar o item novamente (caso estiver disponível).
											</IonCardContent>
										</IonAccordion>
									</IonAccordionGroup>
								</IonCard>
								<IonCard>
									<IonAccordionGroup>
										<IonAccordion value="pergunta1">
											<IonItem slot="header">
												<IonLabel style={{ color: '#e7e7e7' }}>Como devolver itens fora do horário de funcionamento?</IonLabel>
											</IonItem>
											<IonCardContent slot="content">
												Caso o laboratório estiver aberto pode deixar os itens na mesa do responsavel notificando o mesmo por mensagem. Ao retornar os itens serão registrados.
											</IonCardContent>
										</IonAccordion>
									</IonAccordionGroup>
								</IonCard>
								<IonCard>
									<IonAccordionGroup>
										<IonAccordion value="pergunta1">
											<IonItem slot="header">
												<IonLabel style={{ color: '#e7e7e7' }}>Há limite de itens por empréstimo?</IonLabel>
											</IonItem>
											<IonCardContent slot="content">
												Sim, cada usuário pode ter até 5 itens simultaneamente, com valor total não excedendo R$500.
											</IonCardContent>
										</IonAccordion>
									</IonAccordionGroup>
								</IonCard>
							</IonCol>
						</IonRow>
					</IonGrid>

					{/* CTA Final */}
					<IonGrid className="cta-section">
						<IonRow className="ion-justify-content-center">
							<IonCol size="12" sizeMd="8" className="ion-text-center">
								<h2>Pronto para começar?</h2>
								<IonButton className='custom-button' fill="solid" color="primary" routerLink="/ferramentas">
									Explorar Ferramentas
									<IonIcon slot="end" icon={arrowForward} />
								</IonButton>
							</IonCol>
						</IonRow>
					</IonGrid>
				</div>
			</IonContent>
		</IonSplitPane>
	);
};

export default ComoFunciona;