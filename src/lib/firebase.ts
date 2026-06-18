import { initializeApp } from "firebase/app";
import { 
  getFirestore, 
  initializeFirestore,
  collection, 
  getDocs, 
  setDoc, 
  doc, 
  addDoc,
  deleteDoc,
  updateDoc,
  onSnapshot,
  query,
  where,
  orderBy
} from "firebase/firestore";
import { 
  getAuth,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  createUserWithEmailAndPassword
} from "firebase/auth";
import { Product, StoreConfig, Coupon } from "../types";

// Firebase Applet Credentials
const firebaseConfig = {
  apiKey: "AIzaSyDCXu1Q7vNdl43krz5FTtYqllwSGKBdMsk",
  authDomain: "gen-lang-client-0663415339.firebaseapp.com",
  projectId: "gen-lang-client-0663415339",
  storageBucket: "gen-lang-client-0663415339.firebasestorage.app",
  messagingSenderId: "1062958524659",
  appId: "1:1062958524659:web:10646d4d7746eba1176f86"
};

// Initialize app
const app = initializeApp(firebaseConfig);

// Initialize FireStore specifying databaseId we got
const db = getFirestore(app, "ai-studio-4fc68c5b-f77a-418c-ad10-b2892e600c4f");

const auth = getAuth(app);

// Default configurations
const DEFAULT_STORE_CONFIG: StoreConfig = {
  whatsapp: "+55 21 99826-8225",
  instagram: "@lojawigglyfashion",
  facebook: "https://www.facebook.com/lojawigglyfashion",
  tiktok: "lojawigglyfashion",
  street: "Rua Gavião Peixoto",
  number: "9",
  neighborhood: "Icaraí",
  city: "Niterói",
  state: "RJ",
  cepFrom: "24220-301",
  pacBasePrice: 18.90,
  sedexBasePrice: 27.50
};

// Default premium mockup products
const DEFAULT_PRODUCTS: Product[] = [
  {
    id: "prod_1",
    name: "Vestido Midi Seda Pure Gold",
    description: "Vestido midi confeccionado em seda pura com caimento fluido, decote sofisticado e alças ajustáveis. Ideal para eventos luxuosos e noites quentes de verão.",
    price: 389.90,
    promoPrice: 329.90,
    category: "Vestidos",
    sizes: ["P", "M", "G"],
    colors: ["Dourado", "Off-White", "Preto"],
    images: [
      "https://images.unsplash.com/photo-1595777457583-95e059d581b8?q=80&w=600&auto=format&fit=crop",
      "https://images.unsplash.com/photo-1539109136881-3be0616acf4b?q=80&w=600&auto=format&fit=crop"
    ],
    stock: 12,
    createdAt: Date.now() - 1000 * 60 * 60 * 24 * 5 // 5 days ago
  },
  {
    id: "prod_2",
    name: "Conjunto Alfaiataria Noire",
    description: "Conjunto atemporal de blazer estruturado e calça pantalona de cintura alta em crepe premium. Modelagem impecável e botões banhados a ouro.",
    price: 549.90,
    category: "Conjuntos",
    sizes: ["M", "G"],
    colors: ["Preto", "Bege"],
    images: [
      "https://images.unsplash.com/photo-1485968579580-b6d095142e6e?q=80&w=600&auto=format&fit=crop",
      "https://images.unsplash.com/photo-1544005313-94ddf0286df2?q=80&w=600&auto=format&fit=crop"
    ],
    stock: 8,
    createdAt: Date.now() - 1000 * 60 * 60 * 24 * 3 // 3 days ago
  },
  {
    id: "prod_3",
    name: "Blusa Gola Alta Satin Pearl",
    description: "Blusa delicada em cetim acetinado, gola alta com amarração traseira em laço. Textura extremamente macia e brilho perolado exuberante.",
    price: 189.90,
    promoPrice: 159.00,
    category: "Blusas",
    sizes: ["P", "M", "G", "GG"],
    colors: ["Off-White", "Rosé", "Champanhe"],
    images: [
      "https://images.unsplash.com/photo-1551163943-3f6a855d1153?q=80&w=600&auto=format&fit=crop"
    ],
    stock: 25,
    createdAt: Date.now() - 1000 * 60 * 60 * 24 * 2 // 2 days ago
  },
  {
    id: "prod_4",
    name: "Calça Pantalona Rosé Gold",
    description: "Calça pantalona com pregas profundas, confeccionada em alfaiataria leve cor rose gold. Acompanha cinto encapado do mesmo tecido.",
    price: 269.90,
    category: "Calças",
    sizes: ["P", "M", "G"],
    colors: ["Rosé", "Off-White"],
    images: [
      "https://images.unsplash.com/photo-1509631179647-0177331693ae?q=80&w=600&auto=format&fit=crop"
    ],
    stock: 5,
    createdAt: Date.now() - 1000 * 60 * 60 * 24 * 10
  },
  {
    id: "prod_5",
    name: "Trench Coat Wool Camel",
    description: "Sobretudo luxuoso em lã batida premium na icônica cor camel. Forro inteiramente em cetim jacquard personalizado e cinto removível.",
    price: 799.00,
    category: "Casacos",
    sizes: ["M", "G", "GG"],
    colors: ["Bege", "Preto"],
    images: [
      "https://images.unsplash.com/photo-1544025162-d76694265947?q=80&w=600&auto=format&fit=crop",
      "https://images.unsplash.com/photo-1525507119028-ed4c629a60a3?q=80&w=600&auto=format&fit=crop"
    ],
    stock: 4,
    createdAt: Date.now()
  }
];

const DEFAULT_COUPONS: Coupon[] = [
  {
    id: "coup_1",
    code: "WIGGLY10",
    type: "porcentagem",
    value: 10,
    minPurchase: 100,
    active: true,
    createdAt: Date.now()
  },
  {
    id: "coup_2",
    code: "BEMVINDA50",
    type: "valor",
    value: 50,
    minPurchase: 300,
    active: true,
    createdAt: Date.now()
  }
];

// Initialize and seed default data if database is empty
export async function seedInitialDatabase() {
  try {
    const productsRef = collection(db, "products");
    const testSnapshot = await getDocs(productsRef);
    if (testSnapshot.empty) {
      console.log("Seeding initial products into Firestore database...");
      for (const prod of DEFAULT_PRODUCTS) {
        await setDoc(doc(db, "products", prod.id), prod);
      }
    }
    
    const configRef = collection(db, "config");
    const configSnapshot = await getDocs(configRef);
    if (configSnapshot.empty) {
      console.log("Seeding initial config into Firestore database...");
      await setDoc(doc(db, "config", "store"), DEFAULT_STORE_CONFIG);
    }

    const couponsRef = collection(db, "coupons");
    const couponsSnapshot = await getDocs(couponsRef);
    if (couponsSnapshot.empty) {
      console.log("Seeding initial coupons info Firestore database...");
      for (const coupon of DEFAULT_COUPONS) {
        await setDoc(doc(db, "coupons", coupon.id), coupon);
      }
    }

    const categoriesRef = collection(db, "categories");
    const categoriesSnapshot = await getDocs(categoriesRef);
    if (categoriesSnapshot.empty) {
      console.log("Seeding initial categories into Firestore database...");
      const defaultCats = [
        { id: "cat_vestidos", name: "Vestidos", subcategories: ["Vestidos Longos", "Vestidos Curtos", "Vestidos Fiestas"], createdAt: Date.now() },
        { id: "cat_blusas", name: "Blusas", subcategories: ["Regatas", "T-shirts", "Camisas"], createdAt: Date.now() },
        { id: "cat_calcas", name: "Calças", subcategories: ["Jeans", "Alfaiataria", "Pantalonas"], createdAt: Date.now() },
        { id: "cat_conjuntos", name: "Conjuntos", subcategories: ["Conjuntos de Lã", "Conjuntos Alfaiataria"], createdAt: Date.now() },
        { id: "cat_casacos", name: "Casacos", subcategories: ["Cardigans", "Sobretudos", "Jaquetas"], createdAt: Date.now() },
        { id: "cat_acessorios", name: "Acessórios", subcategories: ["Cintos", "Bolsas", "Brincos"], createdAt: Date.now() }
      ];
      for (const cat of defaultCats) {
        await setDoc(doc(db, "categories", cat.id), cat);
      }
    }
  } catch (err) {
    console.warn("Could not seed data, maybe offline or permission rules block it before setup:", err);
  }
}

export { 
  db, 
  auth, 
  collection, 
  getDocs, 
  setDoc, 
  doc, 
  addDoc, 
  deleteDoc, 
  updateDoc, 
  onSnapshot, 
  query, 
  where, 
  orderBy,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  createUserWithEmailAndPassword
};
