"use client";
import { useState, useEffect, useMemo } from "react";

// --- TypeScript Interfaces ---
interface Produto {
  id: number;
  nome: string;
  valor_unitario: number;
}

interface Cliente {
  id: number;
  nome: string;
}

interface Venda {
  id: number;
  data: string;
  quantidade: number;
  cliente: Cliente;
  produto: Produto;
}

// --- UI State & Helper Components ---
enum UIState { Loading, Success, Error, Empty }

const ChartPlaceholder = () => (
  <div className="w-full h-64 bg-slate-50 rounded-lg flex items-center justify-center border border-slate-200">
    <span className="text-slate-500">Chart will be rendered here</span>
  </div>
);

const StatCard = ({ title, value }: { title: string; value: string }) => (
  <div className="bg-white p-6 rounded-lg shadow-sm border border-slate-200">
    <h3 className="text-sm font-medium text-slate-500">{title}</h3>
    <p className="text-2xl font-bold text-slate-800 mt-1">{value}</p>
  </div>
);

const ActionButton = ({ onClick, children, className }: { onClick: () => void; children: React.ReactNode; className?: string }) => (
    <button
        onClick={onClick}
        className={`px-4 py-2 text-sm font-semibold text-white rounded-lg shadow-sm transition-colors ${className}`}
    >
        {children}
    </button>
);

const StateDisplay = ({ message, subMessage }: { message: string; subMessage: string }) => (
    <div className="text-center py-10 px-4 bg-white rounded-lg border border-slate-200">
        <p className="text-lg font-semibold text-slate-700">{message}</p>
        <p className="text-sm text-slate-500 mt-1">{subMessage}</p>
    </div>
);

// --- Main Page Component ---
export default function Home() {
  const [vendas, setVendas] = useState<Venda[]>([]);
  const [uiState, setUiState] = useState<UIState>(UIState.Loading);
  const [searchTerm, setSearchTerm] = useState("");

  // State for forms
  const [clienteNome, setClienteNome] = useState("");
  const [clienteId, setClienteId] = useState("");
  const [produtoNome, setProdutoNome] = useState("");
  const [produtoValor, setProdutoValor] = useState("");
  const [produtoId, setProdutoId] = useState("");

  const API_BASE = "http://localhost:3000";

  const carregarVendas = async () => {
    setUiState(UIState.Loading);
    try {
      const res = await fetch(`${API_BASE}/order`);
      if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
      const json = await res.json();
      const data = json.data || [];
      setVendas(data);
      setUiState(data.length > 0 ? UIState.Success : UIState.Empty);
    } catch (error) {
      console.error("Failed to fetch sales:", error);
      setUiState(UIState.Error);
    }
  };

  useEffect(() => {
    carregarVendas();
  }, []);

  const { totalVendas, topCliente, topProduto } = useMemo(() => {
    if (vendas.length === 0) return { totalVendas: "R$0,00", topCliente: "-", topProduto: "-" };

    let total = 0;
    const clienteVendas: { [key: string]: number } = {};
    const produtoQuantidades: { [key: string]: number } = {};

    vendas.forEach((v) => {
      const valorTotalVenda = v.quantidade * v.produto.valor_unitario;
      total += valorTotalVenda;
      clienteVendas[v.cliente.nome] = (clienteVendas[v.cliente.nome] || 0) + valorTotalVenda;
      produtoQuantidades[v.produto.nome] = (produtoQuantidades[v.produto.nome] || 0) + v.quantidade;
    });

    const findTop = (obj: { [key: string]: number }) => 
        Object.keys(obj).length > 0 
            ? Object.entries(obj).reduce((a, b) => (obj[a[0]] > obj[b[0]] ? a : b))[0] 
            : "-";

    return {
      totalVendas: `R$${total.toFixed(2)}`,
      topCliente: findTop(clienteVendas),
      topProduto: findTop(produtoQuantidades),
    };
  }, [vendas]);

  const uploadDat = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const formData = new FormData();
    formData.append("file", file);

    try {
      const res = await fetch(`${API_BASE}/reader`, { method: "POST", body: formData });
      if (!res.ok) throw new Error("Upload failed");
      alert("Arquivo enviado e processado!");
      carregarVendas();
    } catch (error) {
      console.error("File upload failed:", error);
      alert("Falha no envio do arquivo.");
    }
  };

  const filteredVendas = vendas.filter(
    (venda) =>
      venda.cliente.nome.toLowerCase().includes(searchTerm.toLowerCase()) ||
      venda.produto.nome.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // --- CRUD Handlers ---
  const handleApiCall = async (url: string, method: string, body?: object) => {
    try {
        const options: RequestInit = { method, headers: { "Content-Type": "application/json" } };
        if (body) options.body = JSON.stringify(body);
        const res = await fetch(url, options);
        if (!res.ok) throw new Error(`API call failed: ${method} ${url}`);
        return true;
    } catch (error) {
        console.error(error);
        alert(`Operação falhou. ${error instanceof Error ? error.message : ''}`);
        return false;
    }
  };

  const criarCliente = async () => {
    if (await handleApiCall(`${API_BASE}/client`, "POST", { nome: clienteNome })) {
        alert("Cliente criado!");
        setClienteNome("");
    }
  };

  const atualizarCliente = async () => {
    if (await handleApiCall(`${API_BASE}/client/${clienteId}`, "PATCH", { nome: clienteNome })) {
        alert("Cliente atualizado!");
        setClienteId("");
        setClienteNome("");
    }
  };

  const deletarCliente = async () => {
    if (await handleApiCall(`${API_BASE}/client/${clienteId}`, "DELETE")) {
        alert("Cliente deletado!");
        setClienteId("");
    }
  };

  const criarProduto = async () => {
    if (await handleApiCall(`${API_BASE}/product`, "POST", { nome: produtoNome, valor_unitario: parseFloat(produtoValor) })) {
        alert("Produto criado!");
        setProdutoNome("");
        setProdutoValor("");
    }
  };

  const atualizarProduto = async () => {
    if (await handleApiCall(`${API_BASE}/product/${produtoId}`, "PATCH", { nome: produtoNome, valor_unitario: parseFloat(produtoValor) })) {
        alert("Produto atualizado!");
        setProdutoId("");
        setProdutoNome("");
        setProdutoValor("");
    }
  };

  const deletarProduto = async () => {
    if (await handleApiCall(`${API_BASE}/product/${produtoId}`, "DELETE")) {
        alert("Produto deletado!");
        setProdutoId("");
    }
  };

  const renderContent = () => {
    switch (uiState) {
        case UIState.Loading:
            return <StateDisplay message="Carregando dados..." subMessage="Por favor, aguarde."/>;
        case UIState.Error:
            return <StateDisplay message="Erro ao carregar dados" subMessage="Verifique se o servidor backend está rodando em http://localhost:3000 e tente novamente."/>;
        case UIState.Empty:
            return <StateDisplay message="Nenhuma venda encontrada" subMessage="Faça o upload de um arquivo .dat para começar."/>;
        case UIState.Success:
            return (
                <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                        <thead className="bg-slate-100 text-slate-600 uppercase">
                            <tr>
                                <th className="p-3">Data</th>
                                <th className="p-3">Cliente</th>
                                <th className="p-3">Produto</th>
                                <th className="p-3 text-center">Qtd</th>
                                <th className="p-3 text-right">Valor Unit.</th>
                                <th className="p-3 text-right">Valor Total</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredVendas.map((venda) => (
                                <tr key={venda.id} className="border-b border-slate-200 hover:bg-slate-50">
                                    <td className="p-3">{new Date(venda.data).toLocaleDateString()}</td>
                                    <td className="p-3 font-medium">{venda.cliente.nome}</td>
                                    <td className="p-3">{venda.produto.nome}</td>
                                    <td className="p-3 text-center">{venda.quantidade}</td>
                                    <td className="p-3 text-right">R${venda.produto.valor_unitario.toFixed(2)}</td>
                                    <td className="p-3 text-right font-semibold">R${(venda.quantidade * venda.produto.valor_unitario).toFixed(2)}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            );
    }
  }

  return (
    <div className="bg-slate-50 text-slate-800 min-h-screen">
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex justify-between items-center py-4">
                <h1 className="text-xl font-bold text-slate-900">
                    📊 Relatório de Vendas
                </h1>
                <div className="flex items-center">
                    <label htmlFor="file-upload" className="cursor-pointer bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-semibold shadow-sm">
                        📂 Upload .dat
                    </label>
                    <input id="file-upload" name="file-upload" type="file" className="sr-only" onChange={uploadDat} />
                </div>
            </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <StatCard title="Total de Vendas" value={totalVendas} />
          <StatCard title="Cliente Top" value={topCliente} />
          <StatCard title="Produto + Vendido" value={topProduto} />
        </div>

        <div className="bg-white p-6 rounded-lg shadow-sm border border-slate-200 mb-8">
          <ChartPlaceholder />
        </div>

        <div className="bg-white p-6 rounded-lg shadow-sm border border-slate-200 mb-8">
          <input
            type="text"
            placeholder="Buscar por cliente ou produto..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full p-3 mb-4 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          />
          {renderContent()}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="bg-white p-6 rounded-lg shadow-sm border border-slate-200">
            <h2 className="text-lg font-bold mb-4">👤 Gerenciar Clientes</h2>
            <div className="space-y-4">
                <input type="text" value={clienteNome} onChange={(e) => setClienteNome(e.target.value)} placeholder="Nome do cliente" className="w-full p-3 border border-slate-300 rounded-lg"/>
                <ActionButton onClick={criarCliente} className="bg-blue-600 hover:bg-blue-700 w-full">Adicionar Cliente</ActionButton>
                <div className="flex gap-4">
                    <input type="number" value={clienteId} onChange={(e) => setClienteId(e.target.value)} placeholder="ID para Ação" className="w-full p-3 border border-slate-300 rounded-lg"/>
                    <ActionButton onClick={atualizarCliente} className="bg-yellow-500 hover:bg-yellow-600">Editar</ActionButton>
                    <ActionButton onClick={deletarCliente} className="bg-red-600 hover:bg-red-700">Deletar</ActionButton>
                </div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-lg shadow-sm border border-slate-200">
            <h2 className="text-lg font-bold mb-4">📦 Gerenciar Produtos</h2>
            <div className="space-y-4">
                <div className="flex gap-4">
                    <input type="text" value={produtoNome} onChange={(e) => setProdutoNome(e.target.value)} placeholder="Nome do produto" className="w-full p-3 border border-slate-300 rounded-lg"/>
                    <input type="number" value={produtoValor} onChange={(e) => setProdutoValor(e.target.value)} placeholder="Valor" className="w-1/3 p-3 border border-slate-300 rounded-lg"/>
                </div>
                <ActionButton onClick={criarProduto} className="bg-blue-600 hover:bg-blue-700 w-full">Adicionar Produto</ActionButton>
                <div className="flex gap-4">
                    <input type="number" value={produtoId} onChange={(e) => setProdutoId(e.target.value)} placeholder="ID para Ação" className="w-full p-3 border border-slate-300 rounded-lg"/>
                    <ActionButton onClick={atualizarProduto} className="bg-yellow-500 hover:bg-yellow-600">Editar</ActionButton>
                    <ActionButton onClick={deletarProduto} className="bg-red-600 hover:bg-red-700">Deletar</ActionButton>
                </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
