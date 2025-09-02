import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { IonIcon, IonModal, IonButton, IonAlert } from '@ionic/react';
import { alertCircleOutline, refresh } from 'ionicons/icons'; // Ícone de alerta

const TaxaStatus = () => {
  const [taxaStatus, setTaxaStatus] = useState({
    taxaPaga: false, // Indica se a taxa está paga
    diasRestantes: 0, // Quantidade de dias restantes
  });
  const [user_ID, setUserID] = useState();
  const [currentTax, setCurrentTax] = useState(0); // Valor da taxa atual
  const [showModal, setShowModal] = useState(false); // Controla a exibição do modal
  const [showConfirmation, setShowConfirmation] = useState(false); // Controla a exibição da confirmação
  const [taxa_id, setTaxa_Id] = useState ();
  const token = localStorage.getItem('token');

  useEffect(() => {
    const fetchTaxaStatus = async () => {
      
      if (!token) return;

      try {
        // Busca o ID do usuário
        const response = await axios.get('/api/user', {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        const userId = response.data.id;
        setUserID(userId);

        if (userId) {
          // Verifica o status da taxa
          const taxaResponse = await axios.get(`/api/taxa-status/${userId}`, {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          });

          setTaxaStatus(taxaResponse.data);

          // Busca o valor da taxa atual
          const response2 = await axios.get('/api/get-taxa-emprestimo', {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          });

          setCurrentTax(response2.data.valor);
          setTaxa_Id(response2.data.id);
        }
      } catch (error) {
        console.error('Erro ao verificar status da taxa:', error);
      }
    };

    fetchTaxaStatus();
  }, []);

  // Função para abrir o modal
  const handleOpenModal = () => {
    setShowModal(true);
  };

  // Função para fechar o modal
  const handleCloseModal = () => {
    setShowModal(false);
  };

  // Função para confirmar renovação/pagamento
  const handleConfirm = () => {
    setShowConfirmation(true);
  };

  // Função para prosseguir com a renovação/pagamento
  const handleProceed = async () => {
    setShowConfirmation(false);
    setShowModal(false);

    const novo_saldo = await axios.put(`/api/pagamento-taxa/${user_ID}`,
        {total: currentTax, taxa_id: taxa_id},
        {
            headers: {
                Authorization: `Bearer ${token}`,
            },
        }
    );

    // Redirecionar para a rota de pagamento
    window.location.reload; // Substitua pela sua rota de pagamento
  };

  return (
    <>
      {/* Ícone de alerta */}
      <div
        style={{ color: '#FFA500', display: 'flex', alignItems: 'center', cursor: 'pointer' }}
        onClick={handleOpenModal}
      >
        <IonIcon icon={alertCircleOutline} size="large" color="warning" />
        {taxaStatus.diasRestantes <= 0 ? (
          <span style={{ marginLeft: '5px' }}>Taxa não paga</span>
        ) : (
          <span style={{ marginLeft: '5px' }}>
            Dias restantes: {taxaStatus.diasRestantes} 
          </span>
        )}
      </div>

      {/* Modal com os botões */}
      <IonModal isOpen={showModal} onDidDismiss={handleCloseModal}>
        <div style={{ padding: '20px', textAlign: 'center' }}>
          <h2>{taxaStatus.diasRestantes > 0 ? 'Renovar Taxa' : 'Pagar Taxa'}</h2>
          <p>
            {taxaStatus.diasRestantes > 0
              ? `Deseja renovar sua taxa de empréstimo? Valor: R$ ${currentTax}`
              : `Deseja pagar a taxa de empréstimo? Valor: R$ ${currentTax}`}
          </p>
          <IonButton expand="full" onClick={handleConfirm}>
            {taxaStatus.diasRestantes > 0 ? 'Renovar' : 'Pagar'}
          </IonButton>
          <IonButton expand="full" color="medium" onClick={handleCloseModal}>
            Cancelar
          </IonButton>
        </div>
      </IonModal>

      {/* Confirmação */}
      <IonAlert
        isOpen={showConfirmation}
        onDidDismiss={() => setShowConfirmation(false)}
        header="Confirmação"
        message={
          taxaStatus.diasRestantes > 0
            ? `Deseja mesmo renovar sua taxa de empréstimo? Valor: R$ ${currentTax}`
            : `Deseja mesmo pagar a taxa de empréstimo? Valor: R$ ${currentTax}`
        }
        buttons={[
          {
            text: 'Cancelar',
            role: 'cancel',
            handler: () => setShowConfirmation(false),
          },
          {
            text: 'Confirmar',
            handler: handleProceed,
          },
        ]}
      />
    </>
  );
};

export default TaxaStatus;