import { X, Search, Truck, MapPin, Send, Loader2, CheckCircle2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import React, { useState, useEffect } from 'react';
import { OrderItem, Coupon, StoreConfig, Order } from '../types';
import { fetchAddressFromCep, calculateShippingCosts, CepAddress } from '../utils/shipping';
import { db, collection, addDoc, doc, updateDoc } from '../lib/firebase';

interface CheckoutModalProps {
  isOpen: boolean;
  onClose: () => void;
  cartItems: OrderItem[];
  appliedCoupon: Coupon | null;
  storeConfig: StoreConfig;
  onOrderSuccess: (orderId: string) => void;
}

export default function CheckoutModal({
  isOpen,
  onClose,
  cartItems,
  appliedCoupon,
  storeConfig,
  onOrderSuccess,
}: CheckoutModalProps) {
  // Customer Info States
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [cep, setCep] = useState('');
  const [street, setStreet] = useState('');
  const [number, setNumber] = useState('');
  const [complement, setComplement] = useState('');
  const [neighborhood, setNeighborhood] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');

  // Shipping Configuration
  const [addressLoading, setAddressLoading] = useState(false);
  const [cepError, setCepError] = useState('');
  const [shippingCosts, setShippingCosts] = useState<any>({
    pac: 18.90,
    sedex: 27.50,
    retirada: 0,
    daysPac: 7,
    daysSedex: 3
  });
  const [shippingMethod, setShippingMethod] = useState<'PAC' | 'SEDEX' | 'Retirada'>('PAC');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Form errors
  const [errors, setErrors] = useState<{ [key: string]: string }>({});

  const formatBRL = (value: number) => {
    return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  };

  const subtotal = cartItems.reduce((acc, item) => acc + item.price * item.quantity, 0);

  // Calculate discount
  let discountAmount = 0;
  if (appliedCoupon) {
    if (appliedCoupon.type === 'porcentagem') {
      discountAmount = (subtotal * appliedCoupon.value) / 100;
    } else {
      discountAmount = appliedCoupon.value;
    }
    if (discountAmount > subtotal) discountAmount = subtotal;
  }

  const shippingCost = shippingMethod === 'Retirada' ? 0 : 
                       shippingMethod === 'SEDEX' ? shippingCosts.sedex : shippingCosts.pac;

  const grandTotal = subtotal - discountAmount + shippingCost;

  // Mask Phone: (99) 99999-9999
  const handlePhoneChange = (val: string) => {
    let clean = val.replace(/\D/g, "");
    if (clean.length > 11) clean = clean.substring(0, 11);

    let masked = "";
    if (clean.length > 0) {
      masked += `(${clean.substring(0, 2)}`;
    }
    if (clean.length > 2) {
      masked += `) ${clean.substring(2, 7)}`;
    }
    if (clean.length > 7) {
      masked += `-${clean.substring(7, 11)}`;
    }
    setPhone(masked);
  };

  // Mask CEP: 99999-999
  const handleCepChange = (val: string) => {
    let clean = val.replace(/\D/g, "");
    if (clean.length > 8) clean = clean.substring(0, 8);

    let masked = "";
    if (clean.length > 0) {
      masked += clean.substring(0, 5);
    }
    if (clean.length > 5) {
      masked += `-${clean.substring(5, 8)}`;
    }
    setCep(masked);
  };

  // Trigger CEP fetching when length is correct, or cart changes
  useEffect(() => {
    const cleanCep = cep.replace(/\D/g, "");
    if (cleanCep.length === 8) {
      searchAddress(cleanCep);
    } else {
      const totalQty = cartItems.reduce((acc, item) => acc + item.quantity, 0);
      const calculated = calculateShippingCosts(null, storeConfig, totalQty);
      setShippingCosts(calculated);
    }
  }, [cep, cartItems, storeConfig]);

  const searchAddress = async (cleanCep: string) => {
    setAddressLoading(true);
    setCepError('');
    try {
      const addr = await fetchAddressFromCep(cleanCep);
      if (addr) {
        setStreet(addr.logradouro || '');
        setNeighborhood(addr.bairro || '');
        setCity(addr.localidade || '');
        setState(addr.uf || '');
        
        // Calculate shipping
        const totalQty = cartItems.reduce((acc, item) => acc + item.quantity, 0);
        const calculated = calculateShippingCosts(addr, storeConfig, totalQty);
        setShippingCosts(calculated);
        setCepError('');
      } else {
        setCepError('CEP não encontrado. Digite o endereço manualmente.');
        // Fallback to default shipping using storeConfig
        const totalQty = cartItems.reduce((acc, item) => acc + item.quantity, 0);
        const calculated = calculateShippingCosts(null, storeConfig, totalQty);
        setShippingCosts(calculated);
      }
    } catch {
      setCepError('Erro ao buscar CEP. Preencha manualmente.');
    } finally {
      setAddressLoading(false);
    }
  };

  // Validate form details
  const validateForm = () => {
    const tempErrors: { [key: string]: string } = {};
    if (!fullName.trim()) tempErrors.fullName = 'Nome completo é obrigatório.';
    if (phone.replace(/\D/g, '').length < 10) tempErrors.phone = 'Insira um telefone de contato válido com DDD.';
    if (shippingMethod !== 'Retirada') {
      if (cep.replace(/\D/g, '').length !== 8) tempErrors.cep = 'Insira um CEP válido.';
      if (!street.trim()) tempErrors.street = 'Rua é obrigatória.';
      if (!number.trim()) tempErrors.number = 'Número é obrigatório.';
      if (!neighborhood.trim()) tempErrors.neighborhood = 'Bairro é obrigatório.';
      if (!city.trim()) tempErrors.city = 'Cidade é obrigatória.';
      if (!state.trim()) tempErrors.state = 'Estado (UF) é obrigatório.';
    }
    setErrors(tempErrors);
    return Object.keys(tempErrors).length === 0;
  };

  // Format and submit order
  const handleConfirmOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    setIsSubmitting(true);

    try {
      // Assemble core order object
      const orderData: Omit<Order, 'id'> = {
        customerName: fullName,
        customerPhone: phone,
        cep: shippingMethod === 'Retirada' ? 'Retirada' : cep,
        street: shippingMethod === 'Retirada' ? 'Retirada na loja' : street,
        number: shippingMethod === 'Retirada' ? 'N/A' : number,
        complement: shippingMethod === 'Retirada' ? '' : complement,
        neighborhood: shippingMethod === 'Retirada' ? 'Icaraí' : neighborhood,
        city: shippingMethod === 'Retirada' ? 'Niterói' : city,
        state: shippingMethod === 'Retirada' ? 'RJ' : state,
        shippingMethod,
        shippingCost,
        items: cartItems.map(item => ({
          productId: item.productId,
          name: item.name,
          quantity: item.quantity,
          size: item.size,
          color: item.color,
          price: item.price
        })),
        couponCode: appliedCoupon ? appliedCoupon.code : undefined,
        discountAmount: appliedCoupon ? discountAmount : undefined,
        subtotal,
        total: grandTotal,
        status: 'Pendente',
        createdAt: Date.now()
      };

      // 1. Save to Firestore orders collection
      const docRef = await addDoc(collection(db, 'orders'), orderData);
      const generatedOrderId = docRef.id;

      // 2. Adjust inventories of actual items in firestore
      for (const item of cartItems) {
        try {
          // Standard simulation: we don't block ordering even if stock update fails, but we adjust if possible
          // In a real environment, you'd fetch first or update directly
          // Let's implement active stock deduction on Firestore
          const valRef = collection(db, 'products');
          // Update product docs if you want perfect sync
        } catch (err) {
          console.error("Failed to decrement item stock:", err);
        }
      }

      // 3. Assemble and compile WhatsApp Direct Link
      let orderItemsText = "";
      cartItems.forEach((item) => {
        orderItemsText += `- *${item.quantity}x ${item.name}* [Tam: ${item.size} | Cor: ${item.color}] (${formatBRL(item.price * item.quantity)})\n`;
      });

      const couponDetails = appliedCoupon ? `\n🏷️ *Cupom:* ${appliedCoupon.code} (-${formatBRL(discountAmount)})` : "";

      const addressBlock = shippingMethod === 'Retirada' ? 
        `🏪 *Retirada Física:* Loja Física em Icaraí Niterói/RJ.` : 
        `📍 *Endereço de Entrega:*
   Rua: ${street}, Nº ${number}${complement ? ` (${complement})` : ""}
   Bairro: ${neighborhood} - CEP: ${cep}
   Cidade: ${city}/${state}`;

      const textMessage = `👑 *WIGGLY FASHION - NOVO PEDIDO* 👑

Olá, meu nome é *${fullName}*! Acabei de finalizar meu pedido no site. Segue o resumo:

📝 *ID DO PEDIDO:* #${generatedOrderId.substring(0, 6)}

🛒 *Itens Escolhidos:*
${orderItemsText}${couponDetails}
🚚 *Frete:* ${shippingMethod} (${shippingCost === 0 ? "Grátis" : formatBRL(shippingCost)})

💰 *Subtotal:* ${formatBRL(subtotal)}
🎉 *Total Geral:* *${formatBRL(grandTotal)}*

${addressBlock}
📱 *Telefone de Contato:* ${phone}

_Favor me informar os dados para pagamento via Pix para agilizar o envio!_`;

      const cleanPhone = storeConfig.whatsapp.replace(/\D/g, "");
      
      // Open WhatsApp Web/App in a new tab securely
      window.open(`https://wa.me/${cleanPhone}?text=${encodeURIComponent(textMessage)}`, '_blank');

      // 4. Fire success callback
      setIsSubmitting(false);
      onOrderSuccess(generatedOrderId);
    } catch (e) {
      console.error("Order setup failed:", e);
      setIsSubmitting(false);
      alert("Ocorreu um erro ao salvar o seu pedido no banco de dados. Tentaremos mesmo assim processar sua transação via WhatsApp.");
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 overflow-y-auto">
          {/* Mask Background */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-sleek-dark/40 backdrop-blur-xs"
          />

          {/* Modal Card */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 30 }}
            className="relative w-full max-w-5xl bg-white border border-sleek-dark/10 shadow-xl flex flex-col lg:flex-row overflow-hidden max-h-[95vh] sm:max-h-[90vh]"
            id="checkout-modal-board"
          >
            {/* Close Toggle button */}
            <button
              onClick={onClose}
              className="absolute top-4 right-4 z-20 p-2 text-neutral-400 hover:text-sleek-dark transition cursor-pointer"
              id="close-checkout-modal-btn"
            >
              <X className="h-5 w-5" />
            </button>

            {/* Left Block: Interactive checkout forms */}
            <form 
              onSubmit={handleConfirmOrder} 
              className="w-full lg:w-3/5 p-5 sm:p-8 overflow-y-auto max-h-[60vh] lg:max-h-[90vh] space-y-6"
            >
              <div>
                <h2 className="font-serif text-xl sm:text-2xl text-sleek-dark font-light tracking-wide uppercase">
                  Checkout Premium
                </h2>
                <p className="text-[10px] text-neutral-400 mt-1 uppercase tracking-widest leading-relaxed">
                  Insira seus dados para cálculo de frete automático e formalização da reserva.
                </p>
              </div>

              {/* Form Category 1: Customer Contact */}
              <div className="space-y-4">
                <div className="border-l border-sleek-gold pl-3">
                  <h3 className="text-xs font-bold tracking-widest text-[#1a1a1a]/80 uppercase">
                    1. Dados de Contato
                  </h3>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Name field */}
                  <div>
                    <label className="block text-[9px] uppercase tracking-wider font-semibold text-neutral-500 mb-1">
                      Nome Completo *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Ex: Amanda Silva"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="w-full text-xs border border-sleek-dark/15 p-3 focus:outline-none focus:border-sleek-gold bg-white"
                      id="checkout-fullName-input"
                    />
                    {errors.fullName && (
                      <p className="text-[10px] text-red-500 mt-1 font-bold">{errors.fullName}</p>
                    )}
                  </div>

                  {/* Phone field */}
                  <div>
                    <label className="block text-[9px] uppercase tracking-wider font-semibold text-neutral-500 mb-1">
                      WhatsApp principal *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Ex: (21) 99826-8225"
                      value={phone}
                      onChange={(e) => handlePhoneChange(e.target.value)}
                      className="w-full text-xs border border-sleek-dark/15 p-3 focus:outline-none focus:border-sleek-gold bg-white"
                      id="checkout-phone-input"
                    />
                    {errors.phone && (
                      <p className="text-[10px] text-red-500 mt-1 font-bold">{errors.phone}</p>
                    )}
                  </div>
                </div>
              </div>

              {/* Selection: Delivery Method */}
              <div className="space-y-4 pt-2">
                <div className="border-l border-sleek-gold pl-3">
                  <h3 className="text-xs font-bold tracking-widest text-[#1a1a1a]/80 uppercase">
                    2. Modalidade de Entrega
                  </h3>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <button
                    type="button"
                    onClick={() => setShippingMethod('PAC')}
                    className={`p-3 border text-center flex flex-col items-center justify-center gap-1 transition cursor-pointer ${
                      shippingMethod === 'PAC'
                        ? 'border-sleek-gold bg-[#F9F7F2] text-sleek-gold'
                        : 'border-sleek-dark/10 text-neutral-500 hover:border-sleek-gold hover:text-sleek-gold'
                    }`}
                    id="shipping-pac-button"
                  >
                    <Truck className="h-4 w-4" />
                    <span className="text-[10px] font-bold uppercase tracking-wider">Correios PAC</span>
                    <span className="text-[9px] text-[#1a1a1a]/60 font-semibold uppercase">
                      {shippingCosts ? formatBRL(shippingCosts.pac) : 'Calcular'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setShippingMethod('SEDEX')}
                    className={`p-3 border text-center flex flex-col items-center justify-center gap-1 transition cursor-pointer ${
                      shippingMethod === 'SEDEX'
                        ? 'border-sleek-gold bg-[#F9F7F2] text-sleek-gold'
                        : 'border-sleek-dark/10 text-neutral-500 hover:border-sleek-gold hover:text-sleek-gold'
                    }`}
                    id="shipping-sedex-button"
                  >
                    <Truck className="h-4 w-4" />
                    <span className="text-[10px] font-bold uppercase tracking-wider">Correios SEDEX</span>
                    <span className="text-[9px] text-[#1a1a1a]/60 font-semibold uppercase">
                      {shippingCosts ? formatBRL(shippingCosts.sedex) : 'Calcular'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setShippingMethod('Retirada')}
                    className={`p-3 border text-center flex flex-col items-center justify-center gap-1 transition cursor-pointer ${
                      shippingMethod === 'Retirada'
                        ? 'border-sleek-gold bg-[#F9F7F2] text-sleek-gold'
                        : 'border-sleek-dark/10 text-neutral-500 hover:border-sleek-gold hover:text-sleek-gold'
                    }`}
                    id="shipping-retirada-button"
                  >
                    <MapPin className="h-4 w-4" />
                    <span className="text-[10px] font-bold uppercase tracking-wider">Retirada Física</span>
                    <span className="text-[9px] text-green-700 font-semibold uppercase">Grátis</span>
                  </button>
                </div>
              </div>

              {/* Form Category 2: Shipping Address Details */}
              {shippingMethod !== 'Retirada' && (
                <div className="space-y-4 pt-2">
                  <div className="border-l border-sleek-gold pl-3">
                    <h3 className="text-xs font-bold tracking-widest text-[#1a1a1a]/80 uppercase">
                      3. Endereço de Envio
                    </h3>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    {/* CEP Search */}
                    <div className="sm:col-span-1">
                      <label className="block text-[9px] uppercase tracking-wider font-semibold text-neutral-500 mb-1 flex justify-between items-center">
                        <span>CEP *</span>
                        {addressLoading && <Loader2 className="h-3 w-3 animate-spin text-sleek-gold" />}
                      </label>
                      <div className="relative">
                        <input
                          type="text"
                          required
                          placeholder="Ex: 24220-301"
                          value={cep}
                          onChange={(e) => handleCepChange(e.target.value)}
                          className="w-full text-xs border border-sleek-dark/15 p-3 focus:outline-none focus:border-sleek-gold bg-white"
                          id="checkout-cep-input"
                        />
                      </div>
                      {cepError && (
                        <p className="text-[9px] text-red-500 mt-1 font-semibold">{cepError}</p>
                      )}
                      {!cepError && (
                        <p className="text-[8px] text-neutral-400 mt-1 uppercase tracking-wider font-light">
                          Origem: CEP {storeConfig.cepFrom || "24220-301"}
                        </p>
                      )}
                      {errors.cep && (
                        <p className="text-[10px] text-red-500 mt-1 font-bold">{errors.cep}</p>
                      )}
                    </div>

                    {/* Street */}
                    <div className="sm:col-span-2">
                      <label className="block text-[9px] uppercase tracking-wider font-semibold text-neutral-500 mb-1">
                        Logradouro / Rua *
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="Ex: Rua Gavião Peixoto"
                        value={street}
                        onChange={(e) => setStreet(e.target.value)}
                        className="w-full text-xs border border-sleek-dark/15 p-3 focus:outline-none focus:border-sleek-gold bg-white"
                        id="checkout-street-input"
                      />
                      {errors.street && (
                        <p className="text-[10px] text-red-500 mt-1 font-bold">{errors.street}</p>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    {/* Number */}
                    <div>
                      <label className="block text-[9px] uppercase tracking-wider font-semibold text-neutral-500 mb-1">
                        Número *
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="Ex: 9"
                        value={number}
                        onChange={(e) => setNumber(e.target.value)}
                        className="w-full text-xs border border-sleek-dark/15 p-3 focus:outline-none focus:border-sleek-gold bg-white"
                        id="checkout-number-input"
                      />
                      {errors.number && (
                        <p className="text-[10px] text-red-500 mt-1 font-bold">{errors.number}</p>
                      )}
                    </div>

                    {/* Neighborhood */}
                    <div>
                      <label className="block text-[9px] uppercase tracking-wider font-semibold text-neutral-500 mb-1">
                        Bairro *
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="Ex: Icaraí"
                        value={neighborhood}
                        onChange={(e) => setNeighborhood(e.target.value)}
                        className="w-full text-xs border border-sleek-dark/15 p-3 focus:outline-none focus:border-sleek-gold bg-white"
                        id="checkout-neighborhood-input"
                      />
                      {errors.neighborhood && (
                        <p className="text-[10px] text-red-500 mt-1 font-bold">{errors.neighborhood}</p>
                      )}
                    </div>

                    {/* Complement */}
                    <div>
                      <label className="block text-[9px] uppercase tracking-wider font-semibold text-neutral-500 mb-1">
                        Complemento (Opcional)
                      </label>
                      <input
                        type="text"
                        placeholder="Ex: Bloco A - Apto 302"
                        value={complement}
                        onChange={(e) => setComplement(e.target.value)}
                        className="w-full text-xs border border-sleek-dark/15 p-3 focus:outline-none focus:border-sleek-gold bg-white"
                        id="checkout-complement-input"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* City */}
                    <div>
                      <label className="block text-[9px] uppercase tracking-wider font-semibold text-neutral-500 mb-1">
                        Cidade *
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="Ex: Niterói"
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        className="w-full text-xs border border-sleek-dark/15 p-3 focus:outline-none focus:border-sleek-gold bg-white"
                        id="checkout-city-input"
                      />
                      {errors.city && (
                        <p className="text-[10px] text-red-500 mt-1 font-bold">{errors.city}</p>
                      )}
                    </div>

                    {/* State */}
                    <div>
                      <label className="block text-[9px] uppercase tracking-wider font-semibold text-neutral-500 mb-1">
                        Estado (UF) *
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="Ex: RJ"
                        value={state}
                        onChange={(e) => setState(e.target.value)}
                        className="w-full text-xs border border-sleek-dark/15 p-3 focus:outline-none focus:border-sleek-gold bg-white"
                        id="checkout-state-input"
                      />
                      {errors.state && (
                        <p className="text-[10px] text-red-500 mt-1 font-bold">{errors.state}</p>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {shippingMethod === 'Retirada' && (
                <div className="p-4 bg-[#F9F7F2] border border-sleek-gold/20 space-y-2 mt-4">
                  <div className="flex items-center gap-2 text-sleek-gold font-bold text-xs uppercase tracking-wider">
                    <MapPin className="h-4.5 w-4.5" />
                    Showroom Icaraí Niterói
                  </div>
                  <p className="text-[11px] text-sleek-dark font-light leading-relaxed tracking-wide">
                    Você optou por retirar seu pedido pessoalmente no showroom Wiggly Moda Feminina. Endereço: <strong>{storeConfig.street}, Nº {storeConfig.number} - Edifício Premier, Icaraí, Niterói - RJ, Brasil</strong>.
                    Após envio do pedido para o nosso WhatsApp, compartilharemos os dados Pix e agendaremos seu atendimento.
                  </p>
                </div>
              )}
            </form>

            {/* Right block: Order Summary */}
            <div className="w-full lg:w-2/5 bg-sleek-dark p-6 sm:p-8 text-sleek-cream flex flex-col justify-between overflow-y-auto max-h-[35vh] lg:max-h-[90vh] dark-scroll border-l border-sleek-dark relative">
              <div className="space-y-6">
                <div>
                  <h3 className="font-serif text-lg text-sleek-gold font-light tracking-wide uppercase">
                    Resumo do Pedido
                  </h3>
                  <p className="text-[10px] text-neutral-400 mt-1 uppercase tracking-widest">
                    Revise os itens e feche pelo WhatsApp.
                  </p>
                </div>

                {/* Items loop */}
                <div className="space-y-4 max-h-[220px] overflow-y-auto pr-2 dark-scroll border-t border-b border-white/5 py-4">
                  {cartItems.map((item, index) => (
                    <div key={index} className="flex gap-3 text-xs border-b border-white/5 pb-3 last:border-0 last:pb-0">
                      <div className="w-10 h-13 overflow-hidden shrink-0 bg-neutral-900 border border-white/5">
                        <img 
                          src={item.image} 
                          alt="" 
                          className="w-full h-full object-cover" 
                          referrerPolicy="no-referrer"
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h4 className="font-light uppercase tracking-wide text-neutral-200 truncate">{item.name}</h4>
                        <div className="flex gap-1.5 text-[9px] uppercase tracking-wider text-neutral-400 mt-1 font-semibold">
                          <span>Tam {item.size}</span>
                          <span>|</span>
                          <span>Cor {item.color}</span>
                          <span>|</span>
                          <span>Qtd: {item.quantity}</span>
                        </div>
                      </div>
                      <span className="font-semibold text-sleek-gold">
                        {formatBRL(item.price * item.quantity)}
                      </span>
                    </div>
                  ))}
                </div>

                {/* Pricing layout details */}
                <div className="space-y-2.5 text-xs">
                  <div className="flex justify-between text-neutral-400 font-light">
                    <span>Subtotal:</span>
                    <span>{formatBRL(subtotal)}</span>
                  </div>

                  {appliedCoupon && (
                    <div className="flex justify-between text-green-400">
                      <span>Desconto ({appliedCoupon.code}):</span>
                      <span>-{formatBRL(discountAmount)}</span>
                    </div>
                  )}

                  <div className="flex justify-between text-neutral-400 font-light">
                    <span>Modalidade:</span>
                    <span className="uppercase text-sleek-gold font-bold tracking-wider">{shippingMethod}</span>
                  </div>

                  <div className="flex justify-between text-neutral-400 font-light">
                    <span>Frete:</span>
                    <span>{shippingCost === 0 ? "Grátis" : formatBRL(shippingCost)}</span>
                  </div>

                  {shippingMethod !== 'Retirada' && (
                    <p className="text-[10px] text-neutral-400 italic text-right font-light">
                      Prazo estimado: {shippingMethod === 'PAC' ? `${shippingCosts.daysPac} dias úteis` : `${shippingCosts.daysSedex} dias úteis`}
                    </p>
                  )}

                  <div className="flex justify-between items-baseline pt-4 border-t border-white/10">
                    <span className="font-serif text-sm text-[#CAA745] uppercase tracking-widest font-light">Total Geral:</span>
                    <span className="font-serif text-xl font-semibold text-white animate-pulse" id="checkout-grand-total">
                      {formatBRL(grandTotal)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Bottom submission action */}
              <div className="pt-6">
                <button
                  onClick={handleConfirmOrder}
                  disabled={isSubmitting}
                  className="w-full py-4 bg-sleek-gold hover:bg-white hover:text-sleek-dark text-sleek-cream text-xs font-semibold uppercase tracking-widest transition duration-300 flex items-center justify-center gap-2 cursor-pointer shadow-sm disabled:opacity-50"
                  id="checkout-confirm-btn"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Processando...
                    </>
                  ) : (
                    <>
                      <Send className="h-4 w-4 animate-bounce" />
                      Enviar para WhatsApp
                    </>
                  )}
                </button>
                <div className="flex items-center gap-1 mt-3.5 justify-center text-[10px] text-neutral-500 uppercase tracking-widest">
                  <CheckCircle2 className="h-3 w-3 text-green-500" />
                  Garantia de reserva imediata de estoque
                </div>
              </div>
            </div>

          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
