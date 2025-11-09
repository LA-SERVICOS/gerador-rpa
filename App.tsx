import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useLocalStorage } from './hooks/useLocalStorage';
import { Prestador, Tomador, RpaData, Calculos, EntityType, Endereco } from './types';
import { calculateTaxes, generatePdf, formatCurrency, validateCPF, validateCNPJ, formatCPF, formatCNPJ, sugerirDescricaoComIA } from './services/rpaService';
import { PlusIcon, TrashIcon, DownloadIcon, UserGroupIcon, BuildingOfficeIcon, CloseIcon, SparklesIcon, SpinnerIcon } from './components/icons';

// Entity Selector Component (defined in App.tsx to avoid extra file)
interface EntitySelectorProps<T extends Prestador | Tomador> {
  label: string;
  placeholder: string;
  entities: T[];
  selectedEntity: T | null;
  onSelect: (entity: T | null) => void;
  onAddNew: (name: string, doc: string) => void;
  entityType: EntityType;
}

function EntitySelector<T extends Prestador | Tomador,>({
  label,
  placeholder,
  entities,
  selectedEntity,
  onSelect,
  onAddNew,
  entityType
}: EntitySelectorProps<T>) {
  const [query, setQuery] = useState('');
  const [showDropdown, setShowDropdown] = useState(false);

  useEffect(() => {
    if (selectedEntity) {
      setQuery(selectedEntity.nome);
    } else {
      setQuery('');
    }
  }, [selectedEntity]);

  const filteredEntities = useMemo(() =>
    query.length > 0
      ? entities.filter(e =>
          e.nome.toLowerCase().includes(query.toLowerCase()) ||
          (entityType === EntityType.Prestador ? (e as Prestador).cpf : (e as Tomador).documento).includes(query)
        )
      : [],
    [query, entities, entityType]
  );
  
  const handleSelect = (entity: T) => {
    onSelect(entity);
    setShowDropdown(false);
  };
  
  const handleAddNew = () => {
    // This is a simplified add. A more robust solution would be a modal.
    if(query) {
        onAddNew(query, ''); // Let the management modal handle doc input
        setQuery('');
    }
  }

  return (
    <div className="relative">
      <label htmlFor={label} className="block text-sm font-medium text-gray-700">{label}</label>
      <input
        type="text"
        id={label}
        value={query}
        onChange={(e) => {
            setQuery(e.target.value);
            onSelect(null);
        }}
        onFocus={() => setShowDropdown(true)}
        onBlur={() => setTimeout(() => setShowDropdown(false), 200)}
        className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
        placeholder={placeholder}
      />
      {showDropdown && (query.length > 0 || filteredEntities.length > 0) && (
        <div className="absolute z-10 mt-1 w-full rounded-md bg-white shadow-lg border border-gray-200">
          <ul className="max-h-60 overflow-auto rounded-md py-1 text-base ring-1 ring-black ring-opacity-5 focus:outline-none sm:text-sm">
            {filteredEntities.map((entity) => (
              <li
                key={entity.id}
                onClick={() => handleSelect(entity)}
                className="cursor-pointer select-none relative py-2 pl-3 pr-9 text-gray-900 hover:bg-indigo-600 hover:text-white"
              >
                <span className="block truncate font-normal">{entity.nome}</span>
                <span className="block truncate text-xs text-gray-500">{entityType === EntityType.Prestador ? (entity as Prestador).cpf : (entity as Tomador).documento}</span>
              </li>
            ))}
            {filteredEntities.length === 0 && query && (
                <li
                    onClick={handleAddNew}
                    className="cursor-pointer select-none relative py-2 pl-3 pr-9 text-gray-900 hover:bg-indigo-600 hover:text-white"
                >
                    <span className="italic">"{query}" não encontrado.</span>
                    <span className="font-bold ml-2">Adicionar novo?</span>
                </li>
            )}
          </ul>
        </div>
      )}
    </div>
  );
}

// Address Form Component
interface AddressFormProps {
    address: Partial<Endereco>;
    onAddressChange: (address: Endereco) => void;
    isCepLoading: boolean;
    cepError: string;
    onCepChange: (cep: string) => Promise<void>;
}

const AddressForm: React.FC<AddressFormProps> = ({ address, onAddressChange, isCepLoading, cepError, onCepChange }) => {
    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        onAddressChange({
            ...(address as Endereco),
            [e.target.name]: e.target.value,
        });
    };

    return (
        <div className="grid grid-cols-1 sm:grid-cols-6 gap-x-4 gap-y-2 mt-4 pt-4 border-t">
            <div className="sm:col-span-2">
                <label htmlFor="cep" className="block text-xs font-medium text-gray-600">CEP</label>
                <input type="text" name="cep" id="cep" value={address.cep || ''} onChange={(e) => onCepChange(e.target.value)} className="mt-1 block w-full text-sm rounded-md border-gray-300 shadow-sm" />
                {isCepLoading && <p className="text-xs text-blue-500 mt-1">Buscando...</p>}
                {cepError && <p className="text-xs text-red-500 mt-1">{cepError}</p>}
            </div>
             <div className="sm:col-span-4">
                <label htmlFor="logradouro" className="block text-xs font-medium text-gray-600">Logradouro</label>
                <input type="text" name="logradouro" id="logradouro" value={address.logradouro || ''} onChange={handleChange} className="mt-1 block w-full text-sm rounded-md border-gray-300 shadow-sm" />
            </div>
             <div className="sm:col-span-2">
                <label htmlFor="numero" className="block text-xs font-medium text-gray-600">Número</label>
                <input type="text" name="numero" id="numero" value={address.numero || ''} onChange={handleChange} className="mt-1 block w-full text-sm rounded-md border-gray-300 shadow-sm" />
            </div>
             <div className="sm:col-span-4">
                <label htmlFor="complemento" className="block text-xs font-medium text-gray-600">Complemento</label>
                <input type="text" name="complemento" id="complemento" value={address.complemento || ''} onChange={handleChange} className="mt-1 block w-full text-sm rounded-md border-gray-300 shadow-sm" />
            </div>
             <div className="sm:col-span-2">
                <label htmlFor="bairro" className="block text-xs font-medium text-gray-600">Bairro</label>
                <input type="text" name="bairro" id="bairro" value={address.bairro || ''} onChange={handleChange} className="mt-1 block w-full text-sm rounded-md border-gray-300 shadow-sm" />
            </div>
             <div className="sm:col-span-3">
                <label htmlFor="cidade" className="block text-xs font-medium text-gray-600">Cidade</label>
                <input type="text" name="cidade" id="cidade" value={address.cidade || ''} onChange={handleChange} className="mt-1 block w-full text-sm rounded-md border-gray-300 shadow-sm" />
            </div>
             <div className="sm:col-span-1">
                <label htmlFor="uf" className="block text-xs font-medium text-gray-600">UF</label>
                <input type="text" name="uf" id="uf" value={address.uf || ''} onChange={handleChange} className="mt-1 block w-full text-sm rounded-md border-gray-300 shadow-sm" />
            </div>
        </div>
    );
};


// Entity Management Modal
interface ManageModalProps {
  entityType: EntityType;
  entities: (Prestador | Tomador)[];
  setEntities: React.Dispatch<React.SetStateAction<(Prestador | Tomador)[]>>;
  isOpen: boolean;
  onClose: () => void;
}

const emptyAddress: Endereco = { cep: '', logradouro: '', numero: '', complemento: '', bairro: '', cidade: '', uf: '' };

const ManageModal: React.FC<ManageModalProps> = ({ entityType, entities, setEntities, isOpen, onClose }) => {
    const [newName, setNewName] = useState('');
    const [newDoc, setNewDoc] = useState('');
    const [newNitPis, setNewNitPis] = useState('');
    const [newAddress, setNewAddress] = useState<Endereco>(emptyAddress);
    const [isCepLoading, setIsCepLoading] = useState(false);
    const [cepError, setCepError] = useState('');
    const [error, setError] = useState('');

    const title = entityType === EntityType.Prestador ? 'Prestadores' : 'Tomadores';
    const docLabel = entityType === EntityType.Prestador ? 'CPF' : 'CPF/CNPJ';

    const handleCepChange = async (cep: string) => {
        const cleanedCep = cep.replace(/\D/g, '');
        setNewAddress(prev => ({ ...prev, cep: cleanedCep }));
        setCepError('');
        if (cleanedCep.length === 8) {
            setIsCepLoading(true);
            try {
                const response = await fetch(`https://viacep.com.br/ws/${cleanedCep}/json/`);
                if (!response.ok) throw new Error('Falha na busca.');
                const data = await response.json();
                if (data.erro) {
                    throw new Error('CEP não encontrado.');
                }
                setNewAddress(prev => ({
                    ...prev,
                    logradouro: data.logradouro,
                    bairro: data.bairro,
                    cidade: data.localidade,
                    uf: data.uf,
                }));
            } catch (e: any) {
                setCepError(e.message);
            } finally {
                setIsCepLoading(false);
            }
        }
    }

    useEffect(() => {
        if (!isOpen) {
            setNewName('');
            setNewDoc('');
            setNewNitPis('');
            setNewAddress(emptyAddress);
            setError('');
            setCepError('');
        }
    }, [isOpen]);


    const handleAdd = () => {
        if (!newName || !newDoc) {
            setError('Nome e documento são obrigatórios.');
            return;
        }
        if (entityType === EntityType.Prestador && !validateCPF(newDoc)) {
            setError('CPF inválido.');
            return;
        }
        if (entityType === EntityType.Tomador && !validateCPF(newDoc) && !validateCNPJ(newDoc)) {
            setError('CPF ou CNPJ inválido.');
            return;
        }

        const newEntity = {
            id: crypto.randomUUID(),
            nome: newName,
            ...(entityType === EntityType.Prestador
                ? { cpf: newDoc.replace(/\D/g, ''), nitpis: newNitPis }
                : { documento: newDoc.replace(/\D/g, '') }),
            endereco: newAddress,
        };
        setEntities(prev => [...prev, newEntity] as (Prestador[] & Tomador[]));
        setNewName('');
        setNewDoc('');
        setNewNitPis('');
        setNewAddress(emptyAddress);
        setError('');
    };

    const handleDelete = (id: string) => {
        setEntities(prev => prev.filter(e => e.id !== id));
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex justify-center items-start pt-12">
            <div className="bg-white rounded-lg shadow-xl p-6 w-full max-w-2xl m-4">
                <div className="flex justify-between items-center mb-4">
                    <h2 className="text-xl font-bold text-gray-800">Gerenciar {title}</h2>
                    <button onClick={onClose} className="text-gray-500 hover:text-gray-800">
                       <CloseIcon className="w-6 h-6" />
                    </button>
                </div>
                
                <div className="space-y-4 mb-6 border bg-slate-50 p-4 rounded-md">
                     <h3 className="text-md font-semibold text-gray-700">Adicionar Novo</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <input type="text" placeholder="Nome" value={newName} onChange={e => setNewName(e.target.value)} className="w-full p-2 border rounded"/>
                        <input type="text" placeholder={docLabel} value={newDoc} onChange={e => setNewDoc(e.target.value)} className="w-full p-2 border rounded"/>
                    </div>
                     {entityType === EntityType.Prestador && (
                         <div className="pt-2">
                            <label htmlFor="nitpis" className="block text-xs font-medium text-gray-600 mb-1">NIT/PIS (Opcional)</label>
                            <input id="nitpis" type="text" placeholder="000.00000.00-0" value={newNitPis} onChange={e => setNewNitPis(e.target.value)} className="w-full p-2 border rounded"/>
                        </div>
                    )}
                     <AddressForm
                        address={newAddress}
                        onAddressChange={setNewAddress}
                        isCepLoading={isCepLoading}
                        cepError={cepError}
                        onCepChange={handleCepChange}
                    />

                    {error && <p className="text-red-500 text-sm">{error}</p>}
                    <button onClick={handleAdd} className="w-full bg-indigo-600 text-white p-2 rounded hover:bg-indigo-700 flex items-center justify-center gap-2">
                        <PlusIcon className="w-5 h-5"/> Adicionar
                    </button>
                </div>

                <div className="max-h-60 overflow-y-auto space-y-2">
                    {entities.map(entity => (
                        <div key={entity.id} className="flex justify-between items-center p-3 border rounded bg-gray-50">
                            <div>
                               <p className="font-medium">{entity.nome}</p>
                               {entityType === EntityType.Prestador ? (
                                    <>
                                        <p className="text-sm text-gray-500">CPF: {formatCPF((entity as Prestador).cpf)}</p>
                                        {(entity as Prestador).nitpis && <p className="text-sm text-gray-500">NIT/PIS: {(entity as Prestador).nitpis}</p>}
                                    </>
                               ) : (
                                    <p className="text-sm text-gray-500">
                                      Doc: {(entity as Tomador).documento.length > 11 ? formatCNPJ((entity as Tomador).documento) : formatCPF((entity as Tomador).documento)}
                                    </p>
                               )}
                               <p className="text-xs text-gray-500 mt-1">{entity.endereco?.cidade ? `${entity.endereco.cidade} - ${entity.endereco.uf}` : 'Endereço não cadastrado'}</p>
                            </div>
                            <button onClick={() => handleDelete(entity.id)} className="text-red-500 hover:text-red-700 p-2 rounded-full hover:bg-red-100">
                                <TrashIcon className="w-5 h-5"/>
                            </button>
                        </div>
                    ))}
                    {entities.length === 0 && <p className="text-center text-gray-500 py-4">Nenhum {title.toLowerCase()} cadastrado.</p>}
                </div>
            </div>
        </div>
    );
};


// Main App Component
export default function App() {
  const [prestadores, setPrestadores] = useLocalStorage<Prestador[]>('rpa_prestadores', []);
  const [tomadores, setTomadores] = useLocalStorage<Tomador[]>('rpa_tomadores', []);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalType, setModalType] = useState<EntityType>(EntityType.Prestador);
  const [incluirAdiantamento, setIncluirAdiantamento] = useState(false);

  const [rpaData, setRpaData] = useState<RpaData>({
    prestador: null,
    tomador: null,
    servico: '',
    valorBruto: 0,
    dataPagamento: new Date().toISOString().split('T')[0],
    dependentes: 0,
    valorAdiantamento: 0,
    dataAdiantamento: '',
  });
  
  const [calculos, setCalculos] = useState<Calculos>({ inss: 0, irrf: 0, valorLiquido: 0, valorLiquidoAPagar: 0 });
   const [cepStates, setCepStates] = useState({
        prestador: { loading: false, error: '' },
        tomador: { loading: false, error: '' },
    });
  const [isLoadingSugestao, setIsLoadingSugestao] = useState(false);


  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    const isNumberField = name === 'valorBruto' || name === 'dependentes' || name === 'valorAdiantamento';
    setRpaData(prev => ({ ...prev, [name]: isNumberField ? parseFloat(value) || 0 : value }));
  };

  const handleSugerirDescricao = async () => {
    if (!rpaData.prestador || !rpaData.tomador) {
        alert("Por favor, selecione um prestador e um tomador primeiro.");
        return;
    }

    setIsLoadingSugestao(true);
    try {
        // 1. Monta o contexto para enviar à IA
        const contexto = `Prestador: ${rpaData.prestador.nome}, Tomador: ${rpaData.tomador.nome}`;

        // 2. Chama a função do SEU SERVIÇO (que chama sua API)
        const sugestao = await sugerirDescricaoComIA(contexto);

        // 3. Coloca a resposta da IA diretamente no formulário
        setRpaData(prev => ({ ...prev, servico: sugestao }));
    } catch (error) {
        console.error("Erro ao gerar sugestão:", error);
        setRpaData(prev => ({ ...prev, servico: "Erro ao gerar sugestão." }));
    } finally {
        setIsLoadingSugestao(false);
    }
  };

  const isFormValid = useMemo(() => {
    return rpaData.prestador && rpaData.tomador && rpaData.servico && rpaData.valorBruto > 0 && rpaData.dataPagamento;
  }, [rpaData]);

  useEffect(() => {
    if (!incluirAdiantamento) {
        setRpaData(prev => ({ ...prev, valorAdiantamento: 0, dataAdiantamento: '' }));
    }
  }, [incluirAdiantamento]);

  useEffect(() => {
    const newCalculos = calculateTaxes(rpaData.valorBruto, rpaData.dependentes, rpaData.valorAdiantamento);
    setCalculos(newCalculos);
  }, [rpaData.valorBruto, rpaData.dependentes, rpaData.valorAdiantamento]);
  
  const openModal = (type: EntityType) => {
    setModalType(type);
    setIsModalOpen(true);
  };
  
  const handleAddNewFromSelector = (type: EntityType) => (name: string, doc: string) => {
    openModal(type);
    // You can pre-fill the modal form if desired
  };

    const handleAddressChange = (entityType: EntityType, updatedAddress: Endereco) => {
        const key = entityType === EntityType.Prestador ? 'prestador' : 'tomador';
        const listSetter = entityType === EntityType.Prestador ? setPrestadores : setTomadores;
        
        setRpaData(prev => {
            const currentEntity = prev[key];
            if (!currentEntity) return prev;

            const updatedEntity = { ...currentEntity, endereco: updatedAddress };

            listSetter(list => list.map(item => item.id === updatedEntity.id ? updatedEntity : item) as any);

            return { ...prev, [key]: updatedEntity };
        });
    };
    
    const handleCepSearch = async (entityType: EntityType, cep: string) => {
        const cleanedCep = cep.replace(/\D/g, '');
        const key = entityType === EntityType.Prestador ? 'prestador' : 'tomador';
        const currentEntity = rpaData[key];

        if (currentEntity) {
            handleAddressChange(entityType, {
                ...currentEntity.endereco || emptyAddress,
                cep: cleanedCep,
            });
        }
        
        setCepStates(prev => ({ ...prev, [key]: { loading: false, error: '' }}));

        if (cleanedCep.length === 8) {
            setCepStates(prev => ({ ...prev, [key]: { loading: true, error: '' }}));
            try {
                const response = await fetch(`https://viacep.com.br/ws/${cleanedCep}/json/`);
                if (!response.ok) throw new Error('Falha na busca.');
                const data = await response.json();
                if (data.erro) throw new Error('CEP não encontrado.');
                
                if (rpaData[key]) {
                    handleAddressChange(entityType, {
                        ...(rpaData[key]!.endereco || emptyAddress),
                        cep: cleanedCep,
                        logradouro: data.logradouro,
                        bairro: data.bairro,
                        cidade: data.localidade,
                        uf: data.uf,
                    });
                }
            } catch (e: any) {
                setCepStates(prev => ({ ...prev, [key]: { loading: false, error: e.message }}));
            } finally {
                setCepStates(prev => ({ ...prev, [key]: { ...prev[key], loading: false }}));
            }
        }
    };

  return (
    <div className="min-h-screen bg-slate-100 text-slate-800 font-sans p-4 sm:p-6 lg:p-8">
      <div className="max-w-4xl mx-auto">
        <header className="mb-8">
          <h1 className="text-4xl font-bold text-slate-900">Gerador de RPA</h1>
          <p className="text-slate-600 mt-2">Crie Recibos de Pagamento a Autônomos de forma simples e rápida.</p>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <main className="md:col-span-2 bg-white p-6 sm:p-8 rounded-xl shadow-lg">
            <div className="space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                    <div>
                        <EntitySelector<Prestador>
                            label="Prestador de Serviço (Autônomo)"
                            placeholder="Buscar por nome ou CPF..."
                            entities={prestadores}
                            selectedEntity={rpaData.prestador}
                            onSelect={(p) => setRpaData(prev => ({...prev, prestador: p}))}
                            onAddNew={handleAddNewFromSelector(EntityType.Prestador)}
                            entityType={EntityType.Prestador}
                        />
                         <button onClick={() => openModal(EntityType.Prestador)} className="text-sm text-indigo-600 hover:text-indigo-800 mt-1 flex items-center gap-1">
                            <UserGroupIcon className="w-4 h-4" /> Gerenciar Prestadores
                        </button>
                    </div>
                    <div>
                        <EntitySelector<Tomador>
                            label="Tomador de Serviço (Fonte Pagadora)"
                            placeholder="Buscar por nome ou CNPJ/CPF..."
                            entities={tomadores}
                            selectedEntity={rpaData.tomador}
                            onSelect={(t) => setRpaData(prev => ({...prev, tomador: t}))}
                            onAddNew={handleAddNewFromSelector(EntityType.Tomador)}
                            entityType={EntityType.Tomador}
                        />
                         <button onClick={() => openModal(EntityType.Tomador)} className="text-sm text-indigo-600 hover:text-indigo-800 mt-1 flex items-center gap-1">
                            <BuildingOfficeIcon className="w-4 h-4" /> Gerenciar Tomadores
                        </button>
                    </div>
                </div>

                {(rpaData.prestador || rpaData.tomador) && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-6 border-t">
                        <div>
                            {rpaData.prestador && (
                                <div>
                                    <h3 className="text-md font-semibold text-gray-800 mb-2">Endereço do Prestador</h3>
                                    <AddressForm
                                        address={rpaData.prestador.endereco || emptyAddress}
                                        onAddressChange={(addr) => handleAddressChange(EntityType.Prestador, addr)}
                                        isCepLoading={cepStates.prestador.loading}
                                        cepError={cepStates.prestador.error}
                                        onCepChange={(cep) => handleCepSearch(EntityType.Prestador, cep)}
                                    />
                                </div>
                            )}
                        </div>
                         <div>
                            {rpaData.tomador && (
                                <div>
                                     <h3 className="text-md font-semibold text-gray-800 mb-2">Endereço do Tomador</h3>
                                    <AddressForm
                                        address={rpaData.tomador.endereco || emptyAddress}
                                        onAddressChange={(addr) => handleAddressChange(EntityType.Tomador, addr)}
                                        isCepLoading={cepStates.tomador.loading}
                                        cepError={cepStates.tomador.error}
                                        onCepChange={(cep) => handleCepSearch(EntityType.Tomador, cep)}
                                    />
                                </div>
                            )}
                        </div>
                    </div>
                )}


              <div>
                <label htmlFor="servico" className="block text-sm font-medium text-gray-700">Descrição do Serviço</label>
                <textarea
                  id="servico"
                  name="servico"
                  rows={3}
                  value={rpaData.servico}
                  onChange={handleInputChange}
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
                  placeholder="Ex: Desenvolvimento de website institucional"
                />
                <button
                    type="button"
                    onClick={handleSugerirDescricao}
                    disabled={isLoadingSugestao}
                    className="text-sm text-indigo-600 hover:text-indigo-800 mt-2 disabled:text-gray-400"
                >
                    {isLoadingSugestao ? 'Sugerindo...' : 'Sugerir descrição com IA'}
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                <div>
                  <label htmlFor="valorBruto" className="block text-sm font-medium text-gray-700">Valor Bruto (R$)</label>
                  <input
                    type="number"
                    id="valorBruto"
                    name="valorBruto"
                    value={rpaData.valorBruto || ''}
                    onChange={handleInputChange}
                    className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
                    placeholder="1000.00"
                    min="0"
                  />
                </div>
                <div>
                  <label htmlFor="dependentes" className="block text-sm font-medium text-gray-700">Nº de Dependentes</label>
                  <input
                    type="number"
                    id="dependentes"
                    name="dependentes"
                    value={rpaData.dependentes || ''}
                    onChange={handleInputChange}
                    className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
                    placeholder="0"
                    min="0"
                  />
                </div>
                <div>
                  <label htmlFor="dataPagamento" className="block text-sm font-medium text-gray-700">Data do Pagamento</label>
                  <input
                    type="date"
                    id="dataPagamento"
                    name="dataPagamento"
                    value={rpaData.dataPagamento}
                    onChange={handleInputChange}
                    className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
                  />
                </div>
              </div>
               <div className="space-y-4 pt-4 border-t">
                    <div className="relative flex items-start">
                        <div className="flex h-6 items-center">
                            <input
                                id="incluirAdiantamento"
                                name="incluirAdiantamento"
                                type="checkbox"
                                checked={incluirAdiantamento}
                                onChange={(e) => setIncluirAdiantamento(e.target.checked)}
                                className="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-600"
                            />
                        </div>
                        <div className="ml-3 text-sm leading-6">
                            <label htmlFor="incluirAdiantamento" className="font-medium text-gray-900">
                                Incluir Adiantamento?
                            </label>
                            <p className="text-gray-500">Marque se uma parte do valor já foi paga.</p>
                        </div>
                    </div>

                    {incluirAdiantamento && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 p-4 bg-slate-50 rounded-lg">
                            <div>
                                <label htmlFor="valorAdiantamento" className="block text-sm font-medium text-gray-700">Valor do Adiantamento (R$)</label>
                                <input
                                    type="number"
                                    id="valorAdiantamento"
                                    name="valorAdiantamento"
                                    value={rpaData.valorAdiantamento || ''}
                                    onChange={handleInputChange}
                                    className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
                                    placeholder="200.00"
                                    min="0"
                                />
                            </div>
                            <div>
                                <label htmlFor="dataAdiantamento" className="block text-sm font-medium text-gray-700">Data do Adiantamento</label>
                                <input
                                    type="date"
                                    id="dataAdiantamento"
                                    name="dataAdiantamento"
                                    value={rpaData.dataAdiantamento || ''}
                                    onChange={handleInputChange}
                                    className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
                                />
                            </div>
                        </div>
                    )}
                </div>
            </div>
          </main>
          <aside className="md:col-span-1">
            <div className="sticky top-8 space-y-6">
              <div className="bg-white p-6 rounded-xl shadow-lg">
                <h2 className="text-lg font-bold border-b pb-2 mb-4 text-slate-800">Cálculo do RPA</h2>
                <div className="space-y-3 text-sm">
                  <div className="flex justify-between">
                    <span className="text-slate-600">Valor Bruto:</span>
                    <span className="font-medium">{formatCurrency(rpaData.valorBruto)}</span>
                  </div>
                  <div className="flex justify-between text-red-600">
                    <span className="">(-) INSS (11%):</span>
                    <span className="font-medium">{formatCurrency(calculos.inss)}</span>
                  </div>
                  <div className="flex justify-between text-red-600">
                    <span className="">(-) IRRF:</span>
                    <span className="font-medium">{formatCurrency(calculos.irrf)}</span>
                  </div>
                   <div className="flex justify-between border-t pt-2 mt-2">
                    <span className="text-slate-600 font-semibold">(=) Valor Líquido:</span>
                    <span className="font-semibold">{formatCurrency(calculos.valorLiquido)}</span>
                  </div>
                   {incluirAdiantamento && (
                        <div className="flex justify-between text-amber-600">
                            <span className="">(-) Adiantamento:</span>
                            <span className="font-medium">{formatCurrency(rpaData.valorAdiantamento || 0)}</span>
                        </div>
                    )}
                  <div className="border-t pt-3 mt-3 flex justify-between text-lg font-bold text-sky-800 bg-sky-50 -mx-6 px-6 py-4 rounded-b-xl">
                    <span>Valor a Pagar:</span>
                    <span>{formatCurrency(calculos.valorLiquidoAPagar)}</span>
                  </div>
                </div>
              </div>
              <button
                onClick={() => generatePdf(rpaData, calculos)}
                disabled={!isFormValid}
                className="w-full bg-indigo-600 text-white font-bold py-3 px-4 rounded-lg shadow-md hover:bg-indigo-700 disabled:bg-slate-400 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
              >
                <DownloadIcon className="w-5 h-5"/>
                Gerar e Baixar PDF
              </button>
            </div>
          </aside>
        </div>
      </div>
       <ManageModal
            entityType={modalType}
            entities={modalType === EntityType.Prestador ? prestadores : tomadores}
            setEntities={modalType === EntityType.Prestador ? setPrestadores as any : setTomadores as any}
            isOpen={isModalOpen}
            onClose={() => setIsModalOpen(false)}
        />
    </div>
  );
}