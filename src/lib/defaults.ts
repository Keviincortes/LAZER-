export type SectionConfig = {
  id: string;
  label: string;
  enabled: boolean;
  title: string;
  subtitle: string;
  limit: number;
};

export type SiteSettings = {
  store: {
    name: string;
    legalName: string;
    tagline: string;
    logo: string;
    logoLight: string;
    whatsapp: string;
    email: string;
    address: string;
    city: string;
    hours: string;
    currency: string;
    minOrderNote: string;
  };
  social: {
    instagram: string;
    facebook: string;
    tiktok: string;
    youtube: string;
    maps: string;
  };
  brand: {
    ink: string;
    inkSoft: string;
    orange: string;
    orangeBright: string;
    gold: string;
    textSoft: string;
  };
  shipping: {
    storePickup: boolean;
    pickupNote: string;
    freeOver: number;
    defaultFee: number;
    nationalNote: string;
  };
  payments: {
    contraentrega: { enabled: boolean; note: string };
    transferencia: {
      enabled: boolean;
      bank: string;
      holder: string;
      accountType: string;
      accountNumber: string;
      instructions: string;
    };
  };
  promoStrip: {
    enabled: boolean;
    text: string;
    link: string;
  };
  sections: SectionConfig[];
  analytics: {
    ga4: string;
    metaPixel: string;
    consentRequired: boolean;
  };
  seo: {
    titleTemplate: string;
    defaultTitle: string;
    defaultDescription: string;
    keywords: string;
    ogImage: string;
  };
  legal: {
    about: string;
    warranty: string;
    returns: string;
    privacy: string;
    terms: string;
    shippingPolicy: string;
  };
  trust: {
    items: { icon: string; title: string; text: string }[];
  };
};

export const DEFAULT_HOME_SECTIONS: SectionConfig[] = [
  {
    id: "hero",
    label: "Banner principal",
    enabled: true,
    title: "Banner principal",
    subtitle: "",
    limit: 3,
  },
  {
    id: "categories",
    label: "Categorías destacadas",
    enabled: true,
    title: "Explora por categoría",
    subtitle: "Tecnología, hogar, belleza y más — todo en un solo lugar",
    limit: 8,
  },
  {
    id: "featured",
    label: "Productos destacados",
    enabled: true,
    title: "Selección LAZER",
    subtitle: "Los productos que nuestro equipo destaca esta semana",
    limit: 8,
  },
  {
    id: "offers",
    label: "Ofertas especiales",
    enabled: true,
    title: "Ofertas especiales",
    subtitle: "Precios rebajados por tiempo limitado",
    limit: 8,
  },
  {
    id: "bestsellers",
    label: "Productos más vendidos",
    enabled: true,
    title: "Los más pedidos",
    subtitle: "Lo que más nos piden por WhatsApp",
    limit: 8,
  },
  {
    id: "new",
    label: "Novedades",
    enabled: true,
    title: "Novedades",
    subtitle: "Recién llegados a nuestra bodega",
    limit: 8,
  },
  {
    id: "recommended",
    label: "Productos recomendados",
    enabled: true,
    title: "También te puede interesar",
    subtitle: "Completa tu compra con estos productos",
    limit: 8,
  },
  {
    id: "benefits",
    label: "Beneficios",
    enabled: true,
    title: "Compra con confianza",
    subtitle: "Somos importadores directos, sin intermediarios",
    limit: 4,
  },
  {
    id: "whatsapp",
    label: "Bloque WhatsApp",
    enabled: true,
    title: "¿Necesitas asesoría?",
    subtitle: "Escríbenos por WhatsApp y te ayudamos a elegir",
    limit: 1,
  },
];

export const DEFAULT_SETTINGS: SiteSettings = {
  store: {
    name: "LAZER",
    legalName: "Lazer Electronic Store",
    tagline: "Tecnología para el hogar",
    logo: "/brand/logo.png",
    logoLight: "/brand/logo.png",
    whatsapp: "573156904619",
    email: "ventas@lazermayorista.com",
    address: "Bogotá, Colombia",
    city: "Bogotá",
    hours: "Lun a Sáb · 9:00 a 18:00",
    currency: "COP",
    minOrderNote: "Precios por unidad · Envíos a toda Colombia",
  },
  social: {
    instagram: "https://www.instagram.com/lazerelectronicstore/",
    facebook: "https://www.facebook.com/lazerelectronic",
    tiktok: "https://www.tiktok.com/@lazer_electronicstore",
    youtube: "https://www.youtube.com/channel/UCv9_aRne2VuHRTlPLL632JA",
    maps: "https://g.co/kgs/XCxUXf",
  },
  brand: {
    ink: "#101010",
    inkSoft: "#191919",
    orange: "#D95B18",
    orangeBright: "#FF7518",
    gold: "#FFC629",
    textSoft: "#B8B8B8",
  },
  shipping: {
    storePickup: true,
    pickupNote: "Retiro sin costo en nuestra bodega de Bogotá (con cita previa).",
    freeOver: 150000,
    defaultFee: 15000,
    nationalNote: "Envíos nacionales por transportadora, 1 a 3 días hábiles.",
  },
  payments: {
    contraentrega: {
      enabled: true,
      note: "Pagas al recibir tu pedido. Disponible en ciudades principales.",
    },
    transferencia: {
      enabled: true,
      bank: "",
      holder: "",
      accountType: "",
      accountNumber: "",
      instructions:
        "Realiza la transferencia y envíanos el comprobante por WhatsApp para confirmar tu pedido.",
    },
  },
  promoStrip: {
    enabled: true,
    text: "Importadores directos · Envío gratis en Bogotá por compras desde $150.000",
    link: "/catalogo",
  },
  sections: DEFAULT_HOME_SECTIONS,
  analytics: { ga4: "", metaPixel: "", consentRequired: true },
  seo: {
    titleTemplate: "%s | LAZER",
    defaultTitle: "LAZER · Tecnología para el hogar",
    defaultDescription:
      "Compra tecnología, accesorios, belleza y hogar al mejor precio. Productos por unidad, envíos a toda Colombia y pedido directo por WhatsApp.",
    keywords:
      "tecnología, accesorios, parlantes, audífonos, belleza, hogar, Bogotá, Colombia, LAZER",
    ogImage: "/brand/og-lazer.png",
  },
  legal: {
    about:
      "LAZER es importador y distribuidor directo de tecnología, accesorios, belleza y artículos para el hogar en Colombia. Trabajamos con inventario propio en Bogotá y despachamos a todo el país.",
    warranty:
      "Todos nuestros productos cuentan con garantía directa de 3 meses por defectos de fábrica. La garantía no cubre daños por mal uso, golpes o manipulación indebida.",
    returns:
      "Puedes solicitar cambio o devolución dentro de los 5 días siguientes a la entrega, siempre que el producto esté en su empaque original y sin uso.",
    privacy:
      "Los datos que registras en tu pedido se usan únicamente para gestionar la compra y la entrega. No compartimos tu información con terceros ajenos a la logística del pedido.",
    terms:
      "Los precios publicados están expresados en pesos colombianos (COP) por unidad y pueden cambiar sin previo aviso. La confirmación del pedido se realiza por WhatsApp.",
    shippingPolicy:
      "Despachamos pedidos confirmados en un plazo de 24 a 48 horas hábiles. Los tiempos de entrega dependen de la transportadora y de la ciudad de destino.",
  },
  trust: {
    items: [
      { icon: "shield", title: "Garantía directa", text: "3 meses de respaldo en todos los productos." },
      { icon: "truck", title: "Envíos a Colombia", text: "Despacho el mismo día en Bogotá." },
      { icon: "tag", title: "Precio por unidad", text: "Sin mínimos de compra ni letra pequeña." },
      { icon: "chat", title: "Asesoría real", text: "Te atendemos por WhatsApp, no bots." },
    ],
  },
};
