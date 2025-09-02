import { IonContent, IonPage, IonButton, IonIcon } from '@ionic/react';
import { alertCircleOutline } from 'ionicons/icons';
import { Route, Redirect, RouteProps } from 'react-router-dom';
import { jwtDecode } from 'jwt-decode';

interface ProtectedRouteProps extends RouteProps {
	component: React.ComponentType<any>;
	allowedUserTypes: string[];
}

const ProtectedRoute: React.FC<ProtectedRouteProps> = ({
	component: Component,
	allowedUserTypes,
	...rest
}) => {
	// Funções para verificar autenticação e tipo de usuário
	const isAuthenticated = () => {
		const token = localStorage.getItem('token');

		if (!token) return false;

		try {
			const decodedToken: any = jwtDecode(token);
			const currentTime = Date.now() / 1000;

			return decodedToken.exp > currentTime;
		} catch (error) {
			console.error('Erro ao decodificar o token', error);
			return false;
		}
	};

	const getUserType = () => {
		const token = localStorage.getItem('token');

		if (!token) return null;

		try {
			const decodedToken: any = jwtDecode(token);
			//console.log('Token decodificado:', decodedToken); // Diagnóstico
			return decodedToken.tipo_usuario;
		} catch (error) {
			//console.error('Erro ao decodificar o token', error);
			return null;
		}
	};

	return (
		<Route
			{...rest}
			render={(props) => {
				if (!isAuthenticated()) {
					return <Redirect to="/login" />;
				}

				const userType = getUserType();

				if (!allowedUserTypes.includes(userType)) {
					// Redireciona para a página inicial baseada no tipo de usuário
					return userType === 'admin'
						? <Redirect to="/adminpage" />
						: <Redirect to="/homepage" />;
				}

				return <Component {...props} />;
			}}
		/>
	);
};

// Componente para acesso negado (opcional)
const AccessDenied: React.FC = () => {
	return (
		<IonPage>
			<IonContent className="ion-padding">
				<div style={{ textAlign: 'center', paddingTop: '50%' }}>
					<IonIcon icon={alertCircleOutline} size="large" style={{ fontSize: '48px', color: '#ffce00' }} />
					<h2>Acesso Negado</h2>
					<p>Você não tem permissão para acessar esta página.</p>
					<IonButton routerLink="/homepage">Voltar à Página Inicial</IonButton>
				</div>
			</IonContent>
		</IonPage>
	);
};

export default ProtectedRoute;