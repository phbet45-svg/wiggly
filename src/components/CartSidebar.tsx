import { X, ShoppingBag, Trash2, ArrowRight, Tag, HelpCircle, CheckCircle2, Ticket } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import React, { useState } from 'react';
import { OrderItem, Coupon } from '../types';

interface CartSidebarProps {
  isOpen: boolean;
  onClose: () => void;
  cartItems: OrderItem[];
  allCoupons: Coupon[];
  onUpdateQuantity: (productId: string, size: string, color: string, change: number) => void;
  onRemoveItem: (productId: string, size: string, color: string) => void;
  onApplyCoupon: (coupon: Coupon | null) => void;
  appliedCoupon: Coupon | null;
  onProceedToCheckout: () => void;
}

export default function CartSidebar({
  isOpen,
  onClose,
  cartItems,
  allCoupons,
  onUpdateQuantity,
  onRemoveItem,
  onApplyCoupon,
  appliedCoupon,
  onProceedToCheckout,
}: CartSidebarProps) {
  const [couponCodeInput, setCouponCodeInput] = useState('');
  const [couponError, setCouponError] = useState('');

  const formatBRL = (value: number) => {
    return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  };

  const subtotal = cartItems.reduce((acc, item) => acc + item.price * item.quantity, 0);

  // Validate and apply coupon
  const handleApplyCouponCode = () => {
    setCouponError('');
    if (!couponCodeInput.trim()) return;

    const code = couponCodeInput.trim().toUpperCase();
    const found = allCoupons.find((c) => c.code.toUpperCase() === code && c.active);

    if (!found) {
      setCouponError('Cupom inválido ou expirado.');
      onApplyCoupon(null);
      return;
    }

    if (found.minPurchase && subtotal < found.minPurchase) {
      setCouponError(`Compra mínima para este cupom é ${formatBRL(found.minPurchase)}`);
      onApplyCoupon(null);
      return;
    }

    onApplyCoupon(found);
    setCouponCodeInput('');
  };

  const handleRemoveCoupon = () => {
    onApplyCoupon(null);
    setCouponCodeInput('');
    setCouponError('');
  };

  // Calculate Discount
  let discountAmount = 0;
  if (appliedCoupon && subtotal > 0) {
    if (appliedCoupon.type === 'porcentagem') {
      discountAmount = (subtotal * appliedCoupon.value) / 100;
    } else {
      discountAmount = appliedCoupon.value;
    }
    // Discount can't be greater than subtotal
    if (discountAmount > subtotal) discountAmount = subtotal;
  }

  const finalTotal = subtotal - discountAmount;

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 overflow-hidden">
          {/* Overlay mask */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-neutral-900/30 backdrop-blur-xs"
          />

          {/* Panel slider container */}
          <div className="absolute inset-y-0 right-0 max-w-full flex pl-10">
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 220 }}
              className="w-screen max-w-md bg-white border-l border-sleek-dark/10 shadow-xl flex flex-col justify-between"
              id="shopping-cart-sidebar"
            >
              {/* Header block */}
              <div className="px-6 py-6 border-b border-sleek-dark/5 flex items-center justify-between bg-[#F9F7F2]/40">
                <div className="flex items-center gap-2">
                  <ShoppingBag className="h-4.5 w-4.5 text-sleek-gold" />
                  <h2 className="font-serif text-base tracking-wide font-light text-sleek-dark uppercase">
                    Minha Sacola
                  </h2>
                  <span className="text-[10px] bg-sleek-dark text-sleek-cream px-2.5 py-0.5 font-bold">
                    {cartItems.reduce((sum, item) => sum + item.quantity, 0)}
                  </span>
                </div>
                <button
                  onClick={onClose}
                  className="p-1 text-neutral-400 hover:text-sleek-dark transition cursor-pointer"
                  id="close-cart-btn"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* Items scrollable viewport */}
              <div className="flex-1 overflow-y-auto p-6 space-y-5">
                {cartItems.length === 0 ? (
                  <div className="h-2/3 flex flex-col items-center justify-center text-center space-y-5">
                    <div className="p-4 bg-sleek-cream text-sleek-gold">
                      <ShoppingBag className="h-8 w-8" />
                    </div>
                    <div className="space-y-2">
                      <h3 className="font-serif text-sm px-4 uppercase tracking-widest text-sleek-dark font-light">
                        Sua sacola está vazia
                      </h3>
                      <p className="text-2xs text-neutral-400 max-w-xs font-light tracking-wide px-4">
                        Moda qualificada de vestidos requintados, alfaiataria selecionada e acessórios premium.
                      </p>
                    </div>
                    <button
                      onClick={onClose}
                      className="mt-2 text-xs font-semibold text-sleek-gold hover:text-sleek-dark transition-all uppercase tracking-widest cursor-pointer"
                    >
                      Descobrir Peças
                    </button>
                  </div>
                ) : (
                  cartItems.map((item, index) => (
                    <div
                      key={`${item.productId}-${item.size}-${item.color}`}
                      className="flex items-center gap-4 py-4 border-b border-sleek-dark/5 last:border-0"
                    >
                      {/* Photo Thumbnail */}
                      <div className="w-16 h-20 overflow-hidden shrink-0 bg-neutral-50 relative border border-sleek-dark/5">
                        <img
                          src={item.image || "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?q=80&w=600"}
                          alt={item.name}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      </div>

                      {/* Detail row */}
                      <div className="flex-1 min-w-0">
                        <div className="flex justify-between items-start">
                          <h4 className="text-xs uppercase tracking-wide font-light text-sleek-dark truncate pr-2">
                            {item.name}
                          </h4>
                          <button
                            onClick={() => onRemoveItem(item.productId, item.size, item.color)}
                            className="text-neutral-300 hover:text-red-500 transition-colors cursor-pointer"
                            title="Remover item da sacola"
                            id={`remove-cart-item-${index}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>

                        {/* Selected configs indicator */}
                        <div className="flex items-center gap-1.5 mt-1.5">
                          <span className="text-[9px] uppercase text-neutral-400 font-semibold">Tamanho:</span>
                          <span className="text-[10px] font-bold text-sleek-dark bg-[#F9F7F2] px-2 py-0.5">
                            {item.size}
                          </span>
                          <span className="text-[9px] uppercase text-neutral-400 font-semibold ml-1">Cor:</span>
                          <span className="text-[10px] font-bold text-sleek-dark bg-[#F9F7F2] px-2 py-0.5">
                            {item.color}
                          </span>
                        </div>

                        {/* Add/remove controls and total */}
                        <div className="flex items-center justify-between mt-3.5">
                          <div className="inline-flex items-center border border-sleek-dark/10 p-0.5 bg-neutral-50">
                            <button
                              onClick={() => {
                                if (item.quantity > 1) {
                                  onUpdateQuantity(item.productId, item.size, item.color, -1);
                                } else {
                                  onRemoveItem(item.productId, item.size, item.color);
                                }
                              }}
                              className="px-2 py-0.5 text-2xs text-neutral-500 hover:text-sleek-gold font-bold"
                            >
                              -
                            </button>
                            <span className="px-2.5 text-2xs text-sleek-dark font-semibold">{item.quantity}</span>
                            <button
                              onClick={() => onUpdateQuantity(item.productId, item.size, item.color, 1)}
                              className="px-2 py-0.5 text-2xs text-neutral-500 hover:text-sleek-gold font-bold"
                            >
                              +
                            </button>
                          </div>
                          <span className="text-xs font-semibold text-sleek-dark">
                            {formatBRL(item.price * item.quantity)}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Coupons and Summary Footer */}
              {cartItems.length > 0 && (
                <div className="border-t border-sleek-dark/5 bg-[#F9F7F2]/60 p-6 space-y-5">
                  {/* Coupon section */}
                  <div className="space-y-2">
                    <div className="text-[10px] uppercase tracking-widest text-[#1a1a1a]/60 font-semibold">
                      Cupom de Desconto
                    </div>
                    {appliedCoupon ? (
                      <div className="flex items-center justify-between p-3 bg-green-50 border border-green-150">
                        <div className="flex items-center gap-2">
                          <CheckCircle2 className="h-4.5 w-4.5 text-green-650" />
                          <div>
                            <span className="text-2xs font-extrabold tracking-widest text-green-800 uppercase mr-1">
                              {appliedCoupon.code}
                            </span>
                            <span className="text-[10px] text-green-700 font-light">
                              ({appliedCoupon.type === 'porcentagem' ? `${appliedCoupon.value}% desc.` : `R$ ${appliedCoupon.value} desc.`})
                            </span>
                          </div>
                        </div>
                        <button
                          onClick={handleRemoveCoupon}
                          className="text-2xs text-red-600 hover:underline uppercase tracking-wider font-semibold transition cursor-pointer"
                          id="remove-coupon-btn"
                        >
                          Remover
                        </button>
                      </div>
                    ) : (
                      <div className="flex gap-2">
                        <div className="relative flex-1">
                          <Ticket className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-neutral-450" />
                          <input
                            type="text"
                            placeholder="Insira seu cupom (Ex: WIGGLY10)"
                            value={couponCodeInput}
                            onChange={(e) => setCouponCodeInput(e.target.value)}
                            className="w-full pl-9 pr-3 py-2 text-xs border border-sleek-dark/10 uppercase bg-white focus:outline-none focus:border-sleek-gold"
                            id="coupon-code-input"
                          />
                        </div>
                        <button
                          onClick={handleApplyCouponCode}
                          className="px-4 py-2 bg-sleek-dark hover:bg-sleek-gold text-sleek-cream text-[11px] uppercase tracking-widest transition duration-300 font-semibold cursor-pointer"
                          id="coupon-apply-btn"
                        >
                          Aplicar
                        </button>
                      </div>
                    )}
                    {couponError && (
                      <p className="text-[10px] font-semibold text-red-650 pl-1">
                        {couponError}
                      </p>
                    )}
                  </div>

                  {/* Pricing summary */}
                  <div className="space-y-2.5 pt-3.5 border-t border-sleek-dark/10">
                    <div className="flex justify-between text-xs text-neutral-500 font-light">
                      <span>Subtotal:</span>
                      <span className="font-semibold text-sleek-dark">{formatBRL(subtotal)}</span>
                    </div>

                    {appliedCoupon && (
                      <div className="flex justify-between text-xs text-green-600">
                        <span>Desconto ({appliedCoupon.code}):</span>
                        <span className="font-semibold">-{formatBRL(discountAmount)}</span>
                      </div>
                    )}

                    <div className="flex justify-between items-baseline pt-2 border-t border-dashed border-sleek-dark/10">
                      <span className="font-serif text-sm tracking-wide text-sleek-dark uppercase">Total:</span>
                      <span className="font-serif text-lg font-light text-sleek-gold" id="cart-final-total">
                        {formatBRL(finalTotal)}
                      </span>
                    </div>
                    <p className="text-[9px] text-neutral-400 font-light italic leading-tight text-right uppercase tracking-wider">
                      *Cálculo de frete e prazos efetuado no checkout.
                    </p>
                  </div>

                  {/* Actions buttons */}
                  <div className="pt-2">
                    <button
                      onClick={onProceedToCheckout}
                      className="w-full py-4 bg-sleek-dark hover:bg-sleek-gold text-sleek-cream text-xs font-semibold uppercase tracking-widest transition-all duration-300 flex items-center justify-center gap-2 cursor-pointer shadow-sm"
                      id="proceed-to-checkout-btn"
                    >
                      <span>Ir Para o Checkout</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              )}
            </motion.div>
          </div>
        </div>
      )}
    </AnimatePresence>
  );
}
