import { X, ShoppingBag, Send, AlertTriangle, ChevronLeft, ChevronRight } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import React, { useState, useEffect } from 'react';
import { Product, StoreConfig } from '../types';

interface ProductModalProps {
  product: Product | null;
  onClose: () => void;
  onAddToCart: (product: Product, size: string, color: string, quantity: number) => void;
  storeConfig: StoreConfig;
}

export default function ProductModal({ product, onClose, onAddToCart, storeConfig }: ProductModalProps) {
  const [selectedSize, setSelectedSize] = useState('');
  const [selectedColor, setSelectedColor] = useState('');
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [addedAnimation, setAddedAnimation] = useState(false);

  // Sync state variables once the product opens
  useEffect(() => {
    if (product) {
      setSelectedSize(product.sizes[0] || 'U');
      setSelectedColor(product.colors[0] || 'Única');
      setActiveImageIndex(0);
      setQuantity(1);
      setAddedAnimation(false);
    }
  }, [product]);

  if (!product) return null;

  const formatBRL = (value: number) => {
    return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  };

  const isOutOfStock = product.stock <= 0;

  const handleAddToCart = () => {
    if (quantity > product.stock) return;
    onAddToCart(product, selectedSize, selectedColor, quantity);
    setAddedAnimation(true);
    setTimeout(() => {
      setAddedAnimation(false);
      onClose();
    }, 1200);
  };

  // Pre-formatted inquiry about this specific item via WhatsApp
  const handleWhatsAppInquiry = () => {
    const message = `Olá! Vi o produto *${product.name}* no site e gostaria de saber se está disponível no tamanho ${selectedSize} na cor ${selectedColor}.`;
    const cleanPhone = storeConfig.whatsapp.replace(/\D/g, "");
    window.open(`https://wa.me/${cleanPhone}/?text=${encodeURIComponent(message)}`, '_blank');
  };

  const nextImage = () => {
    if (product.images.length > 1) {
      setActiveImageIndex((prev) => (prev === product.images.length - 1 ? 0 : prev + 1));
    }
  };

  const prevImage = () => {
    if (product.images.length > 1) {
      setActiveImageIndex((prev) => (prev === 0 ? product.images.length - 1 : prev - 1));
    }
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        {/* Blur overlay */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="absolute inset-0 bg-sleek-dark/40 backdrop-blur-xs"
        />

        {/* Modal Main Board */}
        <motion.div
          initial={{ opacity: 0, scale: 0.98, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.98, y: 15 }}
          transition={{ type: 'spring', damping: 25, stiffness: 180 }}
          className="relative w-full max-w-4xl bg-white border border-sleek-dark/10 shadow-xl flex flex-col md:flex-row max-h-[90vh]"
          id="product-details-modal"
        >
          {/* Close button on Top-Right */}
          <button
            onClick={onClose}
            className="absolute top-4 right-4 z-20 p-2 text-neutral-450 hover:text-sleek-dark flex items-center justify-center transition duration-200 cursor-pointer"
            id="close-modal-btn"
          >
            <X className="h-5 w-5" />
          </button>

          {/* Left Media Slider */}
          <div className="w-full md:w-1/2 bg-[#F9F7F2]/30 relative flex flex-col justify-between p-4 md:p-6 overflow-y-auto">
            {/* Active Display Panel */}
            <div className="relative aspect-[3/4] w-full overflow-hidden bg-neutral-100 group border border-sleek-dark/5">
              <img
                src={product.images[activeImageIndex] || "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?q=80&w=600"}
                alt={product.name}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />

              {/* Slider Arrows */}
              {product.images.length > 1 && (
                <>
                  <button
                    onClick={prevImage}
                    className="absolute left-3 top-1/2 -translate-y-1/2 p-2 bg-white/95 text-sleek-dark hover:bg-sleek-dark hover:text-sleek-cream shadow-sm transition-all cursor-pointer"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    onClick={nextImage}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-2 bg-white/95 text-sleek-dark hover:bg-sleek-dark hover:text-sleek-cream shadow-sm transition-all cursor-pointer"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </>
              )}
            </div>

            {/* Thumbnail Navigation Row */}
            {product.images.length > 1 && (
              <div className="flex gap-2 mt-4 overflow-x-auto pb-1">
                {product.images.map((img, idx) => (
                  <button
                    key={idx}
                    onClick={() => setActiveImageIndex(idx)}
                    className={`relative w-16 h-20 border overflow-hidden shrink-0 transition-all cursor-pointer ${
                      idx === activeImageIndex ? 'border-sleek-gold scale-[1.03]' : 'border-neutral-200 opacity-60 hover:opacity-100'
                    }`}
                  >
                    <img 
                      src={img} 
                      alt="" 
                      className="w-full h-full object-cover" 
                      referrerPolicy="no-referrer"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right Descriptions/Configurator Panel */}
          <div className="w-full md:w-1/2 p-6 md:p-8 flex flex-col justify-between overflow-y-auto max-h-[90vh]">
            <div className="space-y-6">
              {/* Category */}
              <div className="text-[10px] uppercase tracking-[0.2em] text-sleek-gold font-bold">
                {product.category}
              </div>

              {/* Title & Price details */}
              <div>
                <h2 className="font-serif text-2xl text-sleek-dark font-light tracking-wide" id="modal-product-title">
                  {product.name}
                </h2>
                <div className="mt-3.5 flex items-baseline gap-3">
                  {product.promoPrice ? (
                    <>
                      <span className="font-serif text-2xl font-light text-sleek-gold">
                        {formatBRL(product.promoPrice)}
                      </span>
                      <span className="text-sm text-neutral-400 line-through">
                        {formatBRL(product.price)}
                      </span>
                    </>
                  ) : (
                    <span className="font-serif text-xl font-light text-sleek-dark">
                      {formatBRL(product.price)}
                    </span>
                  )}
                </div>
              </div>

              {/* Description Body */}
              <p className="text-xs text-neutral-500 leading-relaxed font-light tracking-wide">
                {product.description}
              </p>

              {/* Configurations: Size & Color */}
              <div className="space-y-4 pt-4 border-t border-sleek-dark/5">
                {/* Sizes selection selector */}
                <div>
                  <div className="text-[10px] uppercase tracking-widest text-neutral-400 font-semibold mb-2 flex justify-between">
                    <span>Selecionar Tamanho:</span>
                    <span className="text-sleek-dark font-bold uppercase">{selectedSize}</span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {product.sizes.map((sz) => (
                      <button
                        key={sz}
                        onClick={() => setSelectedSize(sz)}
                        className={`px-3 py-1.5 text-xs min-w-10 text-center tracking-widest border transition-all cursor-pointer ${
                          selectedSize === sz
                            ? 'bg-sleek-dark border-sleek-dark text-sleek-cream font-bold'
                            : 'bg-white border-neutral-200 text-neutral-600 hover:border-sleek-gold hover:text-sleek-gold'
                        }`}
                        id={`size-opt-${sz}`}
                      >
                        {sz}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Colors Selection list */}
                <div>
                  <div className="text-[10px] uppercase tracking-widest text-neutral-400 font-semibold mb-2 flex justify-between">
                    <span>Selecionar Cor:</span>
                    <span className="text-sleek-dark font-bold">{selectedColor}</span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {product.colors.map((color) => (
                      <button
                        key={color}
                        onClick={() => setSelectedColor(color)}
                        className={`px-3 py-1.5 text-xs tracking-widest border transition-all cursor-pointer ${
                          selectedColor === color
                            ? 'bg-sleek-gold border-sleek-gold text-sleek-cream font-bold'
                            : 'bg-neutral-50 border-neutral-200 text-neutral-600 hover:border-sleek-gold hover:text-sleek-gold'
                        }`}
                        id={`color-opt-${color}`}
                      >
                        {color}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Quantity Control Indicator */}
                {!isOutOfStock && (
                  <div>
                    <label className="block text-[10px] uppercase tracking-widest text-neutral-400 font-semibold mb-2">
                      Quantidade:
                    </label>
                    <div className="flex items-center gap-2">
                      <div className="inline-flex items-center border border-sleek-dark/10 p-0.5 bg-neutral-50">
                        <button
                          onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                          className="px-2.5 py-1 text-xs text-neutral-650 hover:text-sleek-gold font-bold transition-colors"
                        >
                          -
                        </button>
                        <span className="px-3 text-xs text-sleek-dark font-semibold">{quantity}</span>
                        <button
                          onClick={() => setQuantity((q) => Math.min(product.stock, q + 1))}
                          className="px-2.5 py-1 text-xs text-neutral-650 hover:text-sleek-gold font-bold transition-colors"
                        >
                          +
                        </button>
                      </div>
                      <span className="text-[10px] text-neutral-400 font-light uppercase tracking-wider pl-1">
                        {product.stock} peças disponíveis
                      </span>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Bottom Actions Row */}
            <div className="mt-8 pt-6 border-t border-sleek-dark/5 flex flex-col gap-3">
              {isOutOfStock ? (
                <div className="p-3 bg-red-50 border border-red-150 flex items-center gap-2.5 text-red-700">
                  <AlertTriangle className="h-4.5 w-4.5 shrink-0" />
                  <span className="text-[11px] font-semibold uppercase tracking-wide leading-tight">
                    Infelizmente esgotado. Contate-nos para solicitar encomenda.
                  </span>
                </div>
              ) : (
                <button
                  onClick={handleAddToCart}
                  disabled={addedAnimation}
                  className={`w-full py-4 px-6 flex items-center justify-center gap-2.5 text-xs uppercase tracking-widest font-semibold transition-all duration-300 cursor-pointer ${
                    addedAnimation
                      ? 'bg-green-600 text-white'
                      : 'bg-sleek-dark hover:bg-sleek-gold text-sleek-cream shadow-sm'
                  }`}
                  id="add-to-cart-modal-btn"
                >
                  <ShoppingBag className="h-4 w-4" />
                  {addedAnimation ? 'Item Adicionado!' : 'Adicionar ao Carrinho'}
                </button>
              )}

              {/* WhatsApp direct inquiry anchor */}
              <button
                onClick={handleWhatsAppInquiry}
                className="w-full py-3.5 px-6 bg-[#F9F7F2] hover:bg-sleek-dark text-sleek-dark hover:text-sleek-cream border border-sleek-dark/10 flex items-center justify-center gap-2 text-[10px] uppercase tracking-widest font-semibold transition-all duration-300 cursor-pointer"
                id="whats-inquiry-btn"
              >
                <Send className="h-3.5 w-3.5 text-sleek-gold" />
                Consultar via WhatsApp
              </button>
            </div>
          </div>

        </motion.div>
      </div>
    </AnimatePresence>
  );
}
