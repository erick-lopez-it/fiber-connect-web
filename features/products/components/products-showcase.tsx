"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import dynamic from "next/dynamic";
import Image from "next/image";
import { useEffect, useMemo, useRef, useState } from "react";
import { FiAlertCircle, FiChevronDown } from "react-icons/fi";
import { TbShoppingCartCheck, TbShoppingCartPlus } from "react-icons/tb";
import { useProducts } from "@/features/products/hooks/use-products";
import type { Product } from "@/features/products/products.types";
import { productsApi } from "@/features/products/services/products.service";
import { resolveApiAssetUrl } from "@/shared/config/api.config";
import {
  ADDED_TO_CART_FEEDBACK_DURATION,
  CRITICAL_STOCK_THRESHOLD,
  STOCK_ERROR_DURATION,
} from "@/shared/config/app.config";
import { useReducedMotion } from "@/shared/hooks/use-reduced-motion";
import type { CatalogProduct } from "@/shared/types/commerce.types";
import {
  DropdownMenu,
  DropdownMenuButton,
  DropdownMenuItem,
  DropdownMenuItems,
} from "@/shared/ui/dropdown-menu";
import { formatPrice } from "@/shared/utils/formatters";

gsap.registerPlugin(ScrollTrigger);

const ProductDetailModal = dynamic(
  () => import("@/features/products/components/product-detail-modal"),
  { ssr: false },
);

export interface ProductsShowcaseProps {
  initialProducts?: Product[];
  initialCategories?: string[];
  onAddToCart?: (product: CatalogProduct, quantity?: number) => boolean;
  cartHydrated?: boolean;
}

export default function ProductsShowcase({
  initialProducts,
  initialCategories,
  onAddToCart,
  cartHydrated = true,
}: ProductsShowcaseProps = {}) {
  const sectionRef = useRef<HTMLDivElement>(null);
  const reducedMotion = useReducedMotion();
  const [addedToCart, setAddedToCart] = useState<{ [key: string]: boolean }>(
    {},
  );
  const [cartAnnouncement, setCartAnnouncement] = useState<string>("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [stockError, setStockError] = useState<string | null>(null);
  const [apiCategories, setApiCategories] = useState<string[]>(
    () => initialCategories ?? [],
  );

  const [activeCat, setActiveCat] = useState("todos");
  const [sortVal, setSortVal] = useState("default");

  const { products, loading, error, refetch } = useProducts({
    initialData: initialProducts,
  });
  const addToCart = onAddToCart ?? (() => false);

  useEffect(() => {
    if (initialCategories !== undefined) return;
    let active = true;
    productsApi
      .getCategories()
      .then((cats) => {
        if (active && Array.isArray(cats)) setApiCategories(cats);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [initialCategories]);

  const categoryOptions = useMemo(() => {
    const productCats = (products ?? [])
      .map((p) => p.category?.trim())
      .filter((c): c is string => Boolean(c));
    const unique = Array.from(new Set([...apiCategories, ...productCats])).sort(
      (a, b) => a.localeCompare(b, "es"),
    );

    if (unique.length > 0) {
      return [
        { id: "todos", label: "Todos" },
        ...unique.map((cat) => ({ id: cat.toLowerCase(), label: cat })),
      ];
    }

    return [
      { id: "todos", label: "Todos" },
      { id: "routers", label: "Routers" },
      { id: "mesh", label: "Mesh" },
      { id: "extensores", label: "Extensores" },
      { id: "modems", label: "Módems" },
    ];
  }, [apiCategories, products]);

  const filteredProducts = useMemo(() => {
    if (!products) return [];
    let list = [...products];

    if (activeCat !== "todos") {
      const searchTerms: Record<string, string[]> = {
        routers: ["router", "enrutador", "ax3000", "ax5400"],
        mesh: ["mesh", "nodo"],
        extensores: ["extensor", "repetidor", "range", "powerline"],
        modems: ["modem", "módem", "ont", "docsis", "gpon"],
      };
      const terms = searchTerms[activeCat] || [activeCat];
      list = list.filter((p) => {
        const cat = p.category?.trim().toLowerCase();
        if (cat) return cat === activeCat;
        const nameDesc = `${p.name} ${p.description || ""}`.toLowerCase();
        return terms.some((term) => nameDesc.includes(term));
      });
    }

    if (sortVal === "price-asc")
      list.sort((a, b) => Number(a.price || 0) - Number(b.price || 0));
    else if (sortVal === "price-desc")
      list.sort((a, b) => Number(b.price || 0) - Number(a.price || 0));
    else if (sortVal === "name")
      list.sort((a, b) =>
        String(a.name || "").localeCompare(String(b.name || "")),
      );

    return list;
  }, [products, activeCat, sortVal]);

  useGSAP(
    () => {
      if (loading || error || products.length === 0) return;

      if (reducedMotion) {
        gsap.set(".products-toolbar", { opacity: 1, y: 0 });
        return;
      }

      gsap.from(".products-toolbar", {
        opacity: 0,
        y: 20,
        duration: 0.8,
        scrollTrigger: {
          trigger: ".products-toolbar",
          start: "top 90%",
          toggleActions: "play none none none",
        },
        ease: "power3.out",
      });
    },
    {
      scope: sectionRef,
      dependencies: [loading, error, products, reducedMotion],
      revertOnUpdate: true,
    },
  );

  useGSAP(
    () => {
      if (loading || error || filteredProducts.length === 0) return;

      if (reducedMotion) {
        gsap.set(".product-card-wrap", { opacity: 1, y: 0 });
        return;
      }

      gsap.fromTo(
        ".product-card-wrap",
        { opacity: 0, y: 35 },
        {
          opacity: 1,
          y: 0,
          duration: 0.6,
          stagger: 0.05,
          ease: "power3.out",
          overwrite: "auto",
        },
      );
    },
    {
      scope: sectionRef,
      dependencies: [filteredProducts, loading, error, reducedMotion],
      revertOnUpdate: true,
    },
  );

  const handleAddToCart = (product: (typeof products)[0]): boolean => {
    const quantity = 1;

    if (product.stock < quantity) {
      setStockError(`Stock insuficiente. Disponible: ${product.stock}`);
      setTimeout(() => setStockError(null), STOCK_ERROR_DURATION);
      return false;
    }

    if (!cartHydrated || !addToCart(product, quantity)) {
      setStockError(
        "No se pudo agregar: revisa el stock y el límite de 20 productos por carrito.",
      );
      return false;
    }

    setAddedToCart((prev) => ({ ...prev, [product.id]: true }));
    setCartAnnouncement(`${product.name} agregado al carrito`);
    setStockError(null);
    setTimeout(() => {
      setAddedToCart((prev) => ({ ...prev, [product.id]: false }));
    }, ADDED_TO_CART_FEEDBACK_DURATION);
    return true;
  };

  const handleOpenModal = (product: Product) => {
    setSelectedProduct(product);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setSelectedProduct(null);
  };

  return (
    <section
      id="productos"
      ref={sectionRef}
      className="relative pt-6 sm:pt-8 pb-20 sm:pb-28 lg:pb-32 overflow-hidden bg-(--background) scroll-mt-20"
    >
      <div className="sr-only" role="status" aria-live="polite">
        {cartAnnouncement}
      </div>

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {!loading && !error && products.length > 0 && (
          <div className="products-toolbar flex flex-col sm:flex-row sm:items-center justify-between gap-4 sm:gap-6 mb-6 sm:mb-8 max-w-7xl mx-auto">
            <div className="flex flex-wrap items-center gap-4 sm:gap-6">
              <div className="flex items-center gap-2.5 shrink-0">
                <span className="text-xs text-secondary font-semibold uppercase tracking-[0.06em]">
                  Filtrar
                </span>
                <DropdownMenu className="relative inline-block text-left">
                  <DropdownMenuButton className="inline-flex w-full justify-between items-center gap-x-1.5 rounded-full bg-(--background-secondary) px-4 py-2.5 text-[13.5px] font-medium text-(--text) shadow-sm ring-1 ring-inset ring-(--border-color) hover:bg-(--hover-bg) transition-all min-w-35 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-(--primary)">
                    {categoryOptions.find((c) => c.id === activeCat)?.label ||
                      "Todos"}
                    <FiChevronDown
                      aria-hidden="true"
                      className="-mr-1 size-5 text-gray-400"
                    />
                  </DropdownMenuButton>

                  <DropdownMenuItems className="absolute left-0 z-30 mt-2 w-48 origin-top-left rounded-xl bg-(--background-secondary) shadow-xl ring-1 ring-black/5 focus:outline-none border border-(--border-color)">
                    <div className="py-1">
                      {categoryOptions.map((cat) => (
                        <DropdownMenuItem key={cat.id}>
                          <button
                            type="button"
                            onClick={() => setActiveCat(cat.id)}
                            className={`block w-full px-4 py-2 text-left text-sm transition-colors hover:bg-(--hover-bg) focus:bg-(--hover-bg) focus:outline-none ${
                              activeCat === cat.id
                                ? "text-(--primary) font-bold"
                                : "text-(--text-secondary)"
                            }`}
                          >
                            {cat.label}
                          </button>
                        </DropdownMenuItem>
                      ))}
                    </div>
                  </DropdownMenuItems>
                </DropdownMenu>
              </div>

              <div className="flex items-center gap-2.5 shrink-0">
                <span className="text-xs text-secondary font-semibold uppercase tracking-[0.06em]">
                  Ordenar
                </span>
                <DropdownMenu className="relative inline-block text-left">
                  <DropdownMenuButton className="inline-flex w-full justify-between items-center gap-x-1.5 rounded-full bg-(--background-secondary) px-4 py-2.5 text-[13.5px] font-medium text-(--text) shadow-sm ring-1 ring-inset ring-(--border-color) hover:bg-(--hover-bg) transition-all min-w-35 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-(--primary)">
                    {[
                      { id: "default", label: "Destacados" },
                      { id: "price-asc", label: "Menor precio" },
                      { id: "price-desc", label: "Mayor precio" },
                      { id: "name", label: "Nombre A–Z" },
                    ].find((s) => s.id === sortVal)?.label || "Destacados"}
                    <FiChevronDown
                      aria-hidden="true"
                      className="-mr-1 size-5 text-gray-400"
                    />
                  </DropdownMenuButton>

                  <DropdownMenuItems className="absolute right-0 z-30 mt-2 w-48 origin-top-right rounded-xl bg-(--background-secondary) shadow-xl ring-1 ring-black/5 focus:outline-none border border-(--border-color)">
                    <div className="py-1">
                      {[
                        { id: "default", label: "Destacados" },
                        { id: "price-asc", label: "Menor precio" },
                        { id: "price-desc", label: "Mayor precio" },
                        { id: "name", label: "Nombre A–Z" },
                      ].map((sort) => (
                        <DropdownMenuItem key={sort.id}>
                          <button
                            type="button"
                            onClick={() => setSortVal(sort.id)}
                            className={`block w-full px-4 py-2 text-left text-sm transition-colors hover:bg-(--hover-bg) focus:bg-(--hover-bg) focus:outline-none ${
                              sortVal === sort.id
                                ? "text-(--primary) font-bold"
                                : "text-(--text-secondary)"
                            }`}
                          >
                            {sort.label}
                          </button>
                        </DropdownMenuItem>
                      ))}
                    </div>
                  </DropdownMenuItems>
                </DropdownMenu>
              </div>
            </div>
          </div>
        )}

        {loading && (
          <div className="flex justify-center items-center py-10 sm:py-16 lg:py-20">
            <div
              role="status"
              aria-label="Cargando productos"
              className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 spinner-primary"
            ></div>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="mx-auto w-fit mb-4 sm:mb-5 lg:mb-6 p-3 sm:p-4 bg-white dark:bg-[#141414] border border-gray-200 dark:border-[#2a2a2a] rounded-lg sm:rounded-xl flex items-center gap-2.5 sm:gap-3 shadow-sm"
          >
            <FiAlertCircle
              className="w-4 h-4 sm:w-5 sm:h-5 text-gray-500 dark:text-gray-400 shrink-0"
              aria-hidden="true"
            />
            <span className="text-xs sm:text-sm font-medium text-gray-700 dark:text-gray-300">
              Productos temporalmente no disponibles
            </span>
            <button
              type="button"
              className="shrink-0 rounded-lg px-3 py-2 text-sm font-medium text-primary hover:bg-(--hover-bg) focus-visible:outline-2 focus-visible:outline-offset-2"
              onClick={() => void refetch()}
            >
              Reintentar catálogo
            </button>
          </div>
        )}

        {stockError && (
          <div
            role="alert"
            aria-live="assertive"
            className="max-w-2xl mx-auto mb-4 sm:mb-5 lg:mb-6 p-3 sm:p-4 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg sm:rounded-xl flex items-center gap-2.5 sm:gap-3"
          >
            <FiAlertCircle
              className="w-4 h-4 sm:w-5 sm:h-5 text-yellow-600 dark:text-yellow-400 shrink-0"
              aria-hidden="true"
            />
            <span className="text-xs sm:text-sm text-yellow-700 dark:text-yellow-300">
              {stockError}
            </span>
          </div>
        )}

        {!loading &&
          !error &&
          products.length > 0 &&
          (filteredProducts.length > 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5 lg:gap-6 max-w-7xl mx-auto">
              {filteredProducts.map((product) => {
                const resolvedSrc = product.imageUrl
                  ? resolveApiAssetUrl(product.imageUrl)
                  : "";
                return (
                  <div
                    key={product.id}
                    id={`product-${product.id}`}
                    className="product-card-wrap"
                  >
                    <div className="relative h-full flex flex-col rounded-3xl sm:rounded-4xl overflow-hidden group bg-(--background-secondary) border border-(--border-color) hover:shadow-2xl transition-all duration-500 ease-out hover:-translate-y-1 hover:border-(--primary) focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-(--primary) p-2.5 sm:p-4 cursor-pointer">
                      <button
                        type="button"
                        onClick={() => handleOpenModal(product)}
                        aria-label={`Ver detalles de ${product.name}`}
                        className="absolute inset-0 z-20 rounded-3xl sm:rounded-4xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-(--primary)"
                      />
                      {product.stock > 0 &&
                        product.stock <= CRITICAL_STOCK_THRESHOLD && (
                          <div className="pointer-events-none absolute top-6 left-6 z-20 px-2.5 py-1 text-[10px] sm:text-xs font-bold rounded-full bg-red-700 text-white shadow-sm">
                            ¡Últimas {product.stock}!
                          </div>
                        )}

                      {product.stock === 0 && (
                        <div className="absolute top-6 left-6 z-20 px-2.5 py-1 text-[10px] sm:text-xs font-bold rounded-full icon-bg text-(--text) shadow-sm">
                          Sin Stock
                        </div>
                      )}

                      <div className="relative aspect-square w-full rounded-2xl sm:rounded-3xl overflow-hidden bg-hover mb-3 sm:mb-5 group-hover:shadow-inner transition-all duration-500">
                        <div className="absolute inset-0 opacity-0 group-hover:opacity-100 bg-linear-to-t from-(--background-secondary) to-transparent transition-opacity duration-500 z-10" />

                        {resolvedSrc ? (
                          <div className="absolute inset-0 w-full h-full p-6 sm:p-8 flex items-center justify-center transition-transform duration-700 ease-[cubic-bezier(0.34,1.56,0.64,1)] group-hover:scale-110 group-hover:-translate-y-2 group-hover:-rotate-2">
                            <Image
                              src={resolvedSrc}
                              alt={product.name}
                              fill
                              className="object-contain drop-shadow-xl"
                              sizes="(max-width: 767px) 50vw, (max-width: 1023px) 33vw, 25vw"
                            />
                          </div>
                        ) : (
                          <div className="absolute inset-0 flex items-center justify-center">
                            <span className="text-sm text-secondary font-medium">
                              Sin imagen
                            </span>
                          </div>
                        )}
                      </div>

                      <div className="flex-1 flex flex-col px-1.5 sm:px-3">
                        <h2 className="text-[15px] sm:text-lg lg:text-xl font-bold mb-1 sm:mb-2 leading-tight line-clamp-1 text-primary">
                          {product.name}
                        </h2>

                        <p className="text-[12px] sm:text-sm mb-3 sm:mb-6 flex-1 line-clamp-2 leading-relaxed">
                          {product.description}
                        </p>

                        <div className="flex items-center justify-between gap-1.5 sm:gap-2 flex-wrap mt-auto pb-1 sm:pb-2 pt-1.5 sm:pt-2">
                          <div className="text-[15px] sm:text-xl font-bold tracking-tight text-primary truncate">
                            <span className="text-[10px] sm:text-sm font-semibold mr-0.5 sm:mr-1">
                              $
                            </span>
                            {formatPrice(product.price)}
                          </div>

                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleAddToCart(product);
                            }}
                            disabled={
                              !cartHydrated ||
                              product.stock === 0 ||
                              addedToCart[product.id]
                            }
                            aria-label={
                              addedToCart[product.id]
                                ? `${product.name} agregado al carrito`
                                : product.stock === 0
                                  ? `${product.name} sin stock`
                                  : `Agregar ${product.name} al carrito`
                            }
                            className={`relative z-30 shrink-0 min-w-22.5 sm:min-w-31.25 px-2.5 sm:px-4 py-1.5 sm:py-2 rounded-full font-semibold text-[11px] sm:text-sm transition-all duration-300 transform active:scale-95 flex items-center justify-center gap-1 sm:gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-(--primary) ${
                              addedToCart[product.id]
                                ? "btn-green text-white shadow-(--success)/30"
                                : product.stock === 0
                                  ? "bg-(--border-color) text-secondary cursor-not-allowed"
                                  : "bg-(--text) hover:opacity-90 text-(--background-secondary) shadow-lg hover:-translate-y-0.5"
                            }`}
                          >
                            {addedToCart[product.id] ? (
                              <>
                                <TbShoppingCartCheck
                                  className="w-4 h-4 sm:w-5 sm:h-5"
                                  aria-hidden="true"
                                />{" "}
                                Agregado
                              </>
                            ) : product.stock === 0 ? (
                              "Sin Stock"
                            ) : (
                              <>
                                <TbShoppingCartPlus
                                  className="w-4 h-4 sm:w-5 sm:h-5"
                                  aria-hidden="true"
                                />{" "}
                                Agregar
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-16 sm:py-20 max-w-7xl mx-auto">
              <p className="text-lg sm:text-xl text-(--text-secondary)">
                No se encontraron productos en esta categoría.
              </p>
            </div>
          ))}

        {!loading && !error && products.length === 0 && (
          <div className="text-center py-16 sm:py-20">
            <p className="text-lg sm:text-xl text-(--text-secondary)">
              No hay productos disponibles en este momento
            </p>
          </div>
        )}
      </div>

      {isModalOpen && (
        <ProductDetailModal
          isOpen={isModalOpen}
          selectedProduct={selectedProduct}
          addedToCart={addedToCart}
          onClose={handleCloseModal}
          onAddToCart={handleAddToCart}
          formatPrice={formatPrice}
        />
      )}
    </section>
  );
}
