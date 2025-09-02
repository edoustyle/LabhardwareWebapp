import React from 'react';
import {
  IonButtons, IonContent, IonHeader, IonMenuButton, IonTitle, IonToolbar, IonSplitPane,
  IonGrid, IonRow, IonCol, IonCard, IonCardHeader, IonCardTitle, IonCardContent, IonItem, IonSelect,
  IonLabel, IonSelectOption
} from '@ionic/react';
import { Bar, Line, Pie } from 'react-chartjs-2';
import { Chart, registerables } from 'chart.js';
import { useParams } from 'react-router';
import { useEffect, useState } from 'react';
import './AdminPage.css';
import MenuAdm from '../components/MenuAdm';
import NotificationIcon from '../components/NotificationIcon';
import LogoutButton from '../components/LogoutButton';

interface ItemEmprestados {
  nome_ferramenta: string;
  total_emprestimos: number;
}
interface ItemVendidos {
  nome_ferramenta: string;
  total_vendas: number;
}
interface TotalDoMes {
  total_emprestimos: number;
  total_vendas: number;
}
interface ItemBaixoEstoque {
  nome: string;
  quantidade_total: number;
}
interface ClientesAtivos {
  nome_cliente: string;
  total_emprestimos: number;
  total_vendas: number;
}
interface ReceitaDoMes {
  receita_total: number;
}
//Gráficos
interface FrequenciaVendasEmprestimos {
  data: string;
  total_vendas: number;
  total_emprestimos: number;
}
interface VendasEmprestimosPorCategoria {
  categoria: string;
  total_vendas: number;
  total_emprestimos: number;
}
interface ReceitaMensal {
  mes: string;
  receita_total: number;
}

Chart.register(...registerables);

const Estatisticas: React.FC = () => {
  const { name } = useParams<{ name: string; }>();
  const [itensMaisEmprestados, setItensMaisEmprestados] = useState<ItemEmprestados[]>([]);
  const [itensMaisVendidos, setItensMaisVendidos] = useState<ItemVendidos[]>([]);
  const [totalDoMes, setTotalDoMes] = useState<TotalDoMes | null>(null);
  const [itensBaixoEstoque, setItensBaixoEstoque] = useState<ItemBaixoEstoque[]>([]);
  const [clientesAtivos, setClientesAtivos] = useState<ClientesAtivos[]>([]);
  const [receitaDoMes, setReceitaDoMes] = useState<ReceitaDoMes | null>(null);
  const [frequenciaVendasEmprestimos, setFrequenciaVendasEmprestimos] = useState<FrequenciaVendasEmprestimos[]>([]);
  const [vendasEmprestimosPorCategoria, setVendasEmprestimosPorCategoria] = useState<VendasEmprestimosPorCategoria[]>([]);
  const [receitaMensal, setReceitaMensal] = useState<ReceitaMensal[]>([]);
  // Novo estado para o filtro de mês/ano
  const [filtroMes, setFiltroMes] = useState<string>(new Date().toISOString().slice(0, 7));
  const [carregando, setCarregando] = useState<boolean>(false);

  // Função para buscar dados com o filtro aplicado
  const buscarDadosComFiltro = async (mesAno: string) => {
    setCarregando(true);
    const [ano, mes] = mesAno.split('-');

    try {
      // Buscar todos os dados com o parâmetro de mês/ano
      const promises = [
        fetch(`/api/estatisticas/itens-mais-emprestados?ano=${ano}&mes=${mes}`).then(r => r.json()),
        fetch(`/api/estatisticas/itens-mais-vendidos?ano=${ano}&mes=${mes}`).then(r => r.json()),
        fetch(`/api/estatisticas/total-mes?ano=${ano}&mes=${mes}`).then(r => r.json()),
        fetch(`/api/estatisticas/itens-baixo-estoque`).then(r => r.json()), // Estoques não dependem do mês
        fetch(`/api/estatisticas/clientes-mais-ativos?ano=${ano}&mes=${mes}`).then(r => r.json()),
        fetch(`/api/estatisticas/receita-total?ano=${ano}&mes=${mes}`).then(r => r.json()),
        fetch(`/api/estatisticas/frequencia-vendas-emprestimos?ano=${ano}&mes=${mes}`).then(r => r.json()),
        fetch(`/api/estatisticas/vendas-emprestimos-por-categoria?ano=${ano}&mes=${mes}`).then(r => r.json()),
        fetch(`/api/estatisticas/receita-mensal`).then(r => r.json()) // Receita mensal é histórico, não filtrado por mês
      ];
      const results = await Promise.all(promises);
      setItensMaisEmprestados(results[0]);
      setItensMaisVendidos(results[1]);
      setTotalDoMes(results[2]);
      setItensBaixoEstoque(results[3]);
      setClientesAtivos(results[4]);
      setReceitaDoMes(results[5]);
      setFrequenciaVendasEmprestimos(results[6]);
      setVendasEmprestimosPorCategoria(results[7]);
      setReceitaMensal(results[8]);

    } catch (error) {
      console.error('Erro ao buscar dados:', error);
    } finally {
      setCarregando(false);
    }
  };

  useEffect(() => {
    buscarDadosComFiltro(filtroMes);
  }, [filtroMes]);

  // Gerar opções de meses/anos (últimos 12 meses)
  const gerarOpcoesMeses = () => {
    const opcoes = [];
    const dataAtual = new Date();

    for (let i = 0; i < 12; i++) {
      const data = new Date(dataAtual.getFullYear(), dataAtual.getMonth() - i, 1);
      const valor = data.toISOString().slice(0, 7);
      const nome = data.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });

      opcoes.push({ valor, nome });
    }

    return opcoes;
  };


  const data = {
    labels: frequenciaVendasEmprestimos.map((item) => item.data), // Dias do mês
    datasets: [
      {
        label: 'Vendas',
        data: frequenciaVendasEmprestimos.map((item) => item.total_vendas),
        borderColor: 'rgba(75, 192, 192, 1)',
        fill: false,
      },
      {
        label: 'Empréstimos',
        data: frequenciaVendasEmprestimos.map((item) => item.total_emprestimos),
        borderColor: 'rgba(153, 102, 255, 1)',
        fill: false,
      },
    ],
  };

  const data2 = {
    labels: vendasEmprestimosPorCategoria.map((item) => item.categoria), // Categorias
    datasets: [
      {
        label: 'Vendas',
        data: vendasEmprestimosPorCategoria.map((item) => item.total_vendas),
        backgroundColor: 'rgba(75, 192, 192, 0.6)', // Cor para vendas
      },
      {
        label: 'Empréstimos',
        data: vendasEmprestimosPorCategoria.map((item) => item.total_emprestimos),
        backgroundColor: 'rgba(153, 102, 255, 0.6)', // Cor para empréstimos
      },
    ],
  };

  const data3 = {
    labels: clientesAtivos.map((cliente) => cliente.nome_cliente), // Nomes dos clientes
    datasets: [
      {
        label: 'Compras',
        data: clientesAtivos.map((cliente) => cliente.total_vendas), // Quantidade de empréstimos
        backgroundColor: 'rgba(75, 192, 192, 0.6)', // Cor para empréstimos
      },
      {
        label: 'Empréstimos',
        data: clientesAtivos.map((cliente) => cliente.total_emprestimos), // Quantidade de compras
        backgroundColor: 'rgba(153, 102, 255, 0.6)', // Cor para compras
      },
    ],
  };

  const data4 = {
    labels: receitaMensal.map((item) => item.mes), // Meses
    datasets: [
      {
        label: 'Receita Mensal',
        data: receitaMensal.map((item) => item.receita_total), // Receita total
        borderColor: 'rgba(75, 192, 192, 1)', // Cor da linha
        fill: false,
      },
    ],
  };

  const options = {
    scales: {
      y: {
        beginAtZero: true,
      },
    },
  };

  return (
    <IonSplitPane contentId="main">
      <MenuAdm />
      <IonContent className="admin-page-content">
        <IonHeader>
          <IonToolbar>
            <IonButtons slot="start">
              <IonMenuButton />
            </IonButtons>
            <IonTitle className="title">Estatísticas</IonTitle>
            <IonButtons slot="end">
              <NotificationIcon />
              <LogoutButton />
            </IonButtons>
          </IonToolbar>
        </IonHeader>
        <IonGrid>
          {/* Filtro de mês/ano */}
          <IonItem>
            <IonLabel>Filtrar por mês:</IonLabel>
            <IonSelect
              value={filtroMes}
              onIonChange={e => setFiltroMes(e.detail.value)}
              interface="popover"
            >
              {gerarOpcoesMeses().map(opcao => (
                <IonSelectOption key={opcao.valor} value={opcao.valor}>
                  {opcao.nome}
                </IonSelectOption>
              ))}
            </IonSelect>
          </IonItem>
          {carregando ? (
            <IonRow>
              <IonCol>
                <p>Carregando dados...</p>
              </IonCol>
            </IonRow>
          ) : (
            <IonGrid>
              <IonRow>
                {/* Seus cards de estatísticas existentes */}
                <IonCol size="12" size-md="6">
                  <IonCard>
                    <IonCardHeader>
                      <IonCardTitle>Itens Mais Emprestados</IonCardTitle>
                    </IonCardHeader>
                    <IonCardContent>
                      {itensMaisEmprestados.map((item) => (
                        <li key={item.nome_ferramenta}>
                          {item.nome_ferramenta}: {item.total_emprestimos} empréstimos
                        </li>
                      ))}
                    </IonCardContent>
                  </IonCard>
                </IonCol>
                <IonCol size="12" size-md="6">
                  <IonCard>
                    <IonCardHeader>
                      <IonCardTitle>Itens Mais Vendidos</IonCardTitle>
                    </IonCardHeader>
                    <IonCardContent>
                      {itensMaisVendidos.map((item) => (
                        <li key={item.nome_ferramenta}>
                          {item.nome_ferramenta}: {item.total_vendas} unidade(s)
                        </li>
                      ))}
                    </IonCardContent>
                  </IonCard>
                </IonCol>
                {/* ... outros cards ... */}

              </IonRow>
              <IonRow>
                {/* Seus gráficos existentes */}
                <IonCol size="12">
                  <IonCard>
                    <IonCardHeader>
                      <IonCardTitle>Frequência de Vendas e Empréstimos no Mês</IonCardTitle>
                    </IonCardHeader>
                    <IonCardContent>
                      <Line data={data} options={options} />
                    </IonCardContent>
                  </IonCard>
                </IonCol>

                {/* ... outros gráficos ... */}

              </IonRow>
            </IonGrid>
          )}
          <IonRow>
            <IonCol size="12" size-md="6">
              <IonCard>
                <IonCardHeader>
                  <IonCardTitle>Clientes Mais Ativos</IonCardTitle>
                </IonCardHeader>
                <IonCardContent>
                  {clientesAtivos.map((item) => (
                    <li key={item.nome_cliente}>
                      {item.nome_cliente}: {item.total_emprestimos} Empréstimo(s) e {item.total_vendas} Compra(s)
                    </li>
                  ))}
                </IonCardContent>
              </IonCard>
            </IonCol>
            <IonCol size="12" size-md="6">
              <IonCard>
                <IonCardHeader>
                  <IonCardTitle>Total do Mês</IonCardTitle>
                </IonCardHeader>
                <IonCardContent>
                  {totalDoMes ? ( // Verifica se totalDoMes não é null
                    <>
                      <li>
                        Empréstimos: {totalDoMes.total_emprestimos}
                      </li>
                      <li>
                        Vendas: {totalDoMes.total_vendas}
                      </li>
                    </>
                  ) : (
                    <p>Carregando...</p>
                  )}
                </IonCardContent>
              </IonCard>
            </IonCol>
          </IonRow>
          <IonRow>
            <IonCol size="12">
              <IonCard>
                <IonCardHeader>
                  <IonCardTitle>Distribuição de Vendas e Empréstimos por Categoria no Mês</IonCardTitle>
                </IonCardHeader>
                <IonCardContent>
                  <Bar data={data2} options={options} />
                </IonCardContent>
              </IonCard>
            </IonCol>
            <IonCol size="12" size-md="6">
              <IonCard>
                <IonCardHeader>
                  <IonCardTitle>Itens com Baixo Estoque</IonCardTitle>
                </IonCardHeader>
                <IonCardContent>
                  {itensBaixoEstoque.map((item) => (
                    <li key={item.nome}>
                      {item.nome}: {item.quantidade_total} unidade(s)
                    </li>
                  ))}
                </IonCardContent>
              </IonCard>
            </IonCol>
            <IonCol size="12" size-md="6">
              <IonCard>
                <IonCardHeader>
                  <IonCardTitle>Receita do Mês</IonCardTitle>
                </IonCardHeader>
                <IonCardContent>
                  {receitaDoMes ? ( // Verifica se totalDoMes não é null
                    <>
                      Receita Mensal: {receitaDoMes.receita_total} R$
                    </>
                  ) : (
                    <p>Carregando...</p>
                  )}
                </IonCardContent>
              </IonCard>
            </IonCol>
            <IonCol size="12">
              <IonCard>
                <IonCardHeader>
                  <IonCardTitle>Clientes Mais Ativos</IonCardTitle>
                </IonCardHeader>
                <IonCardContent>
                  <Bar data={data3} options={options} />
                </IonCardContent>
              </IonCard>
            </IonCol>
            <IonCol size="12">
              <IonCard>
                <IonCardHeader>
                  <IonCardTitle>Receita Mensal ao Longo do Tempo</IonCardTitle>
                </IonCardHeader>
                <IonCardContent>
                  <Line data={data4} options={options} />
                </IonCardContent>
              </IonCard>
            </IonCol>
          </IonRow>
        </IonGrid>
      </IonContent>
    </IonSplitPane>
  );
};

export default Estatisticas;