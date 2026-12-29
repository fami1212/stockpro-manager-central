import { inventoryValue } from '@/lib/inventoryValue';

import { useState, useMemo } from 'react';
import { Plus, Package, Search, AlertTriangle, TrendingUp, Edit2, Trash2, Boxes, PackageX, Store, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ProductForm } from '@/components/ProductForm';
import { CategoryModal } from '@/components/CategoryModal';
import { UnitModal } from '@/components/UnitModal';
import { EmptyState } from '@/components/EmptyState';
import { StockAlerts } from '@/components/StockAlerts';
import { PaginationControls } from '@/components/PaginationControls';
import { useApp, Product } from '@/contexts/AppContext';
import { usePagination } from '@/hooks/usePagination';
import { Badge } from '@/components/ui/badge';
import { LoadingSpinner } from '@/components/LoadingSpinner';
import { calculateUnitMargin, getStockStatus } from '@/lib/productPricing';

interface StockModuleProps {
  onNavigateToPurchases?: () => void; // kept for backward compat but no longer needed
}

export const StockModule = (_props: StockModuleProps) => {
  const { products, categories, units, deleteProduct, loading, initialized } = useApp();
  const [showProductForm, setShowProductForm] = useState(false);
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [showUnitModal, setShowUnitModal] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | undefined>();
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  const filteredProducts = useMemo(() => {
    return products.filter(product => {
      const matchesSearch = product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          product.reference.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesCategory = categoryFilter === 'all' || product.category === categoryFilter;
      const matchesStatus = statusFilter === 'all' || getStockStatus(product.stock, product.alert_threshold) === statusFilter;
      
      return matchesSearch && matchesCategory && matchesStatus;
    });
  }, [products, searchTerm, categoryFilter, statusFilter]);

  const {
    currentData: paginatedProducts,
    currentPage,
    totalPages,
    totalItems,
    hasNextPage,
    hasPreviousPage,
    goToPage
  } = usePagination({
    data: filteredProducts,
    itemsPerPage: 10
  });

  const totalValue = products.reduce((sum, product) => sum + inventoryValue(product), 0);
  const lowStockCount = products.filter(p => getStockStatus(p.stock, p.alert_threshold) === 'Stock bas').length;
  const outOfStockCount = products.filter(p => getStockStatus(p.stock, p.alert_threshold) === 'Rupture').length;

  const handleEditProduct = (product: Product) => {
    setSelectedProduct(product);
    setShowProductForm(true);
  };

  const handleDeleteProduct = async (id: string) => {
    if (window.confirm('Êtes-vous sûr de vouloir supprimer ce produit ?')) {
      await deleteProduct(id);
    }
  };

  const handleCloseProductForm = () => {
    setShowProductForm(false);
    setSelectedProduct(undefined);
  };

  if (!initialized || loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <LoadingSpinner size="lg" text="Chargement des produits..." />
      </div>
    );
  }

  return (
    <div className="space-y-4 lg:space-y-6 animate-fade-in">
      {/* Boutique stock dashboard */}
      <section className="relative isolate overflow-hidden rounded-[1.75rem] border border-primary/20 bg-gradient-to-br from-primary/10 via-card to-accent/10 p-5 shadow-lg md:p-7">
        <div aria-hidden="true" className="pointer-events-none absolute -right-10 -top-20 h-64 w-64 rounded-full bg-primary/10 blur-3xl" />
        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl">
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-primary/15 bg-background/70 px-3 py-1 text-xs font-semibold uppercase tracking-[0.16em] text-primary shadow-sm">
              <Sparkles className="h-3.5 w-3.5" /> Boutique · Vue stock
            </div>
            <h2 className="text-2xl font-bold tracking-tight text-foreground md:text-3xl">Votre boutique, en un coup d’œil</h2>
            <p className="mt-2 max-w-xl text-sm leading-6 text-muted-foreground md:text-base">Suivez les quantités, le prix de revient, la marge et les seuils de réapprovisionnement de chaque produit.</p>
            <div className="mt-5 flex flex-wrap gap-2">
              <Button onClick={() => setShowProductForm(true)} className="gap-2 rounded-xl shadow-md">
                <Plus className="h-4 w-4" /> Nouveau produit
              </Button>
              <Button onClick={() => setShowCategoryModal(true)} variant="outline" className="rounded-xl bg-background/70">Catégories</Button>
              <Button onClick={() => setShowUnitModal(true)} variant="outline" className="rounded-xl bg-background/70">Unités</Button>
            </div>
          </div>

          <div className="relative mx-auto hidden h-64 w-80 shrink-0 lg:block" style={{ perspective: '1100px' }} aria-hidden="true">
            <div className="absolute inset-3 rounded-full bg-primary/10 blur-2xl" />
            <div className="absolute bottom-3 left-4 right-3 h-32 rounded-[2rem] border border-primary/20 bg-gradient-to-br from-primary/15 via-primary/5 to-accent/10 shadow-xl" style={{ transform: 'rotateX(62deg) rotateZ(-28deg)' }} />
            <div className="absolute bottom-8 left-9 right-8 h-28 rounded-[1.6rem] border border-border/60 bg-card/50 shadow-[0_24px_50px_hsl(var(--foreground)/0.12)]" style={{ transform: 'rotateX(62deg) rotateZ(-28deg)' }} />

            <div className="absolute right-8 top-4 h-48 w-56" style={{ transform: 'rotateY(-16deg) rotateX(4deg) rotateZ(-3deg)', transformStyle: 'preserve-3d' }}>
              <div className="absolute inset-0 rounded-2xl border border-border/80 bg-card/90 shadow-2xl backdrop-blur-md" />
              <div className="absolute -top-4 left-2 right-2 flex h-10 items-center gap-2 rounded-xl border border-primary/20 bg-gradient-to-r from-primary to-accent px-3 text-primary-foreground shadow-lg">
                <Store className="h-4 w-4" />
                <span className="text-[10px] font-bold uppercase tracking-[0.18em]">Ma boutique</span>
                <span className="ml-auto h-2 w-2 rounded-full bg-success-foreground/90" />
              </div>
              <div className="absolute inset-x-3 top-10 bottom-3 rounded-xl border border-border/60 bg-background/80 p-2.5">
                <div className="grid h-full grid-rows-3 gap-2">
                  {[0, 1, 2].map((row) => (
                    <div key={row} className="relative flex items-end justify-center gap-2 rounded-lg border-b-[5px] border-primary/20 bg-muted/40 px-2 pb-1.5 shadow-[0_4px_0_hsl(var(--foreground)/0.04)]">
                      {[0, 1, 2, 3].map((item) => (
                        <div
                          key={item}
                          className={`relative w-7 rounded-t-md border border-border/70 shadow-md ${
                            (row + item) % 4 === 0 ? 'h-7 bg-gradient-to-br from-primary/35 to-primary/10' :
                            (row + item) % 4 === 1 ? 'h-9 bg-gradient-to-br from-accent/30 to-accent/10' :
                            (row + item) % 4 === 2 ? 'h-6 bg-gradient-to-br from-success/30 to-success/10' :
                            'h-8 bg-gradient-to-br from-warning/35 to-warning/10'
                          }`}
                        >
                          <span className="absolute inset-x-1 top-2 h-1 rounded-full bg-background/70" />
                        </div>
                      ))}
                    </div>
                  ))}
                </div>
              </div>
              <div className="absolute -right-3 top-2 h-40 w-3 rounded-r-lg border border-border/70 bg-muted/80" style={{ transform: 'rotateY(38deg) translateZ(-5px)' }} />
            </div>

            <div className="absolute bottom-12 left-3 flex h-16 w-16 items-center justify-center rounded-2xl border border-primary/25 bg-gradient-to-br from-primary/20 to-card shadow-xl" style={{ transform: 'rotateY(18deg) rotateX(8deg) rotateZ(-9deg)' }}>
              <Package className="h-8 w-8 text-primary" />
            </div>
            <div className="absolute bottom-16 right-0 flex h-12 w-12 items-center justify-center rounded-xl border border-accent/25 bg-gradient-to-br from-accent/20 to-card shadow-lg" style={{ transform: 'rotateY(-18deg) rotateX(8deg) rotateZ(8deg)' }}>
              <Boxes className="h-6 w-6 text-accent" />
            </div>
          </div>
        </div>
      </section>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="dashboard-card group rounded-2xl p-4 shadow-md transition-all duration-300 hover:-translate-y-1 hover:shadow-xl lg:p-6">
          <div className="flex items-center justify-between mb-3">
            <div className="w-10 h-10 lg:w-12 lg:h-12 rounded-xl bg-info/10 flex items-center justify-center group-hover:scale-110 transition-transform">
              <Boxes className="w-5 h-5 lg:w-6 lg:h-6 text-info" />
            </div>
            <Badge variant="secondary" className="text-xs hidden sm:inline-flex">Total</Badge>
          </div>
          <p className="text-xl lg:text-3xl font-bold text-foreground">{products.length}</p>
          <p className="text-xs lg:text-sm text-muted-foreground mt-1">Produits</p>
        </div>

        <div className="dashboard-card group rounded-2xl p-4 shadow-md transition-all duration-300 hover:-translate-y-1 hover:shadow-xl lg:p-6">
          <div className="flex items-center justify-between mb-3">
            <div className="w-10 h-10 lg:w-12 lg:h-12 rounded-xl bg-success/10 flex items-center justify-center group-hover:scale-110 transition-transform">
              <TrendingUp className="w-5 h-5 lg:w-6 lg:h-6 text-success" />
            </div>
            <Badge className="bg-success/10 text-success hover:bg-success/20 text-xs hidden sm:inline-flex">Prix de revient</Badge>
          </div>
          <p className="text-xl lg:text-3xl font-bold text-foreground">{totalValue.toLocaleString()}</p>
          <p className="text-xs lg:text-sm text-muted-foreground mt-1">CFA au coût d’achat</p>
        </div>

        <div className="dashboard-card group rounded-2xl p-4 shadow-md transition-all duration-300 hover:-translate-y-1 hover:shadow-xl lg:p-6">
          <div className="flex items-center justify-between mb-3">
            <div className="w-10 h-10 lg:w-12 lg:h-12 rounded-xl bg-warning/10 flex items-center justify-center group-hover:scale-110 transition-transform">
              <AlertTriangle className="w-5 h-5 lg:w-6 lg:h-6 text-warning" />
            </div>
            <Badge className="bg-warning/10 text-warning hover:bg-warning/20 text-xs hidden sm:inline-flex">Alerte</Badge>
          </div>
          <p className="text-xl lg:text-3xl font-bold text-foreground">{lowStockCount}</p>
          <p className="text-xs lg:text-sm text-muted-foreground mt-1">Stock bas</p>
        </div>

        <div className="dashboard-card group rounded-2xl p-4 shadow-md transition-all duration-300 hover:-translate-y-1 hover:shadow-xl lg:p-6">
          <div className="flex items-center justify-between mb-3">
            <div className="w-10 h-10 lg:w-12 lg:h-12 rounded-xl bg-destructive/10 flex items-center justify-center group-hover:scale-110 transition-transform">
              <PackageX className="w-5 h-5 lg:w-6 lg:h-6 text-destructive" />
            </div>
            <Badge variant="destructive" className="text-xs hidden sm:inline-flex">Urgent</Badge>
          </div>
          <p className="text-xl lg:text-3xl font-bold text-foreground">{outOfStockCount}</p>
          <p className="text-xs lg:text-sm text-muted-foreground mt-1">Rupture</p>
        </div>
      </div>

      <StockAlerts />

      {/* Products List */}
      <div className="dashboard-card p-4 lg:p-6">
        <div className="flex flex-col lg:flex-row gap-4 mb-6">
          <div className="flex-1">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
              <Input
                placeholder="Rechercher un produit..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 bg-background"
              />
            </div>
          </div>
          <div className="flex gap-2">
            <Select value={categoryFilter} onValueChange={setCategoryFilter}>
              <SelectTrigger className="w-40 bg-background">
                <SelectValue placeholder="Catégorie" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Toutes catégories</SelectItem>
                {categories.map((category) => (
                  <SelectItem key={category.id} value={category.name}>
                    {category.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-32 bg-background">
                <SelectValue placeholder="Statut" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tous statuts</SelectItem>
                <SelectItem value="En stock">En stock</SelectItem>
                <SelectItem value="Stock bas">Stock bas</SelectItem>
                <SelectItem value="Rupture">Rupture</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {paginatedProducts.length === 0 ? (
          <div className="text-center py-12">
            <div className="w-16 h-16 rounded-full bg-muted mx-auto mb-4 flex items-center justify-center">
              <Package className="w-8 h-8 text-muted-foreground" />
            </div>
            <p className="text-muted-foreground mb-4">
              {searchTerm || categoryFilter !== 'all' || statusFilter !== 'all' 
                ? "Aucun produit ne correspond à vos critères."
                : "Aucun produit enregistré"
              }
            </p>
            <Button onClick={() => setShowProductForm(true)} className="gap-2">
              <Plus className="w-4 h-4" />
              Ajouter un produit
            </Button>
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden lg:block overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-border">
                    <th className="text-left py-3 px-4 font-semibold text-foreground">Produit</th>
                    <th className="text-left py-3 px-4 font-semibold text-foreground">Catégorie</th>
                    <th className="text-left py-3 px-4 font-semibold text-foreground">Stock</th>
                    <th className="text-left py-3 px-4 font-semibold text-foreground">Coût unitaire</th>
                    <th className="text-left py-3 px-4 font-semibold text-foreground">Vente & marge</th>
                    <th className="text-left py-3 px-4 font-semibold text-foreground">Seuil d’alerte</th>
                    <th className="text-left py-3 px-4 font-semibold text-foreground">Statut</th>
                    <th className="text-left py-3 px-4 font-semibold text-foreground">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedProducts.map((product, index) => (
                    <tr 
                      key={product.id} 
                      className="border-b border-border/50 transition-all hover:-translate-y-px hover:bg-muted/50 hover:shadow-sm animate-fade-in"
                      style={{ animationDelay: `${index * 30}ms` }}
                    >
                      <td className="py-3 px-4">
                        <div>
                          <p className="font-medium text-foreground">{product.name}</p>
                          <p className="text-sm text-muted-foreground">Réf. {product.reference}{product.barcode ? ` · ${product.barcode}` : ''}</p>
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <Badge variant="secondary">{product.category}</Badge>
                      </td>
                      <td className="py-3 px-4">
                        <span className="text-foreground font-medium">{product.stock} {product.unit}</span>
                      </td>
                      <td className="py-3 px-4 font-medium tabular-nums text-foreground">
                        {product.buy_price.toLocaleString('fr-FR', { maximumFractionDigits: 2 })} CFA
                      </td>
                      <td className="py-3 px-4">
                        {(() => {
                          const margin = calculateUnitMargin(product.buy_price, product.sell_price);
                          return <div className="text-sm">
                            <p className="font-medium text-foreground">Vente : {product.sell_price.toLocaleString('fr-FR', { maximumFractionDigits: 2 })} CFA</p>
                            <p className={`mt-0.5 font-semibold ${margin.amount >= 0 ? 'text-success' : 'text-destructive'}`}>
                              Marge : {margin.amount.toLocaleString('fr-FR', { maximumFractionDigits: 2 })} CFA ({margin.percentage.toLocaleString('fr-FR', { maximumFractionDigits: 1 })} %)
                            </p>
                          </div>;
                        })()}
                      </td>
                      <td className="py-3 px-4">
                        <span className="inline-flex rounded-lg border border-border bg-muted/50 px-2.5 py-1 text-sm font-medium text-foreground">
                          {product.alert_threshold} {product.unit}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        {(() => {
                          const productStatus = getStockStatus(product.stock, product.alert_threshold);
                          return <Badge
                            variant="secondary"
                            className={`${
                              productStatus === 'En stock'
                                ? 'bg-success/10 text-success'
                                : productStatus === 'Stock bas'
                                ? 'bg-warning/10 text-warning'
                                : 'bg-destructive/10 text-destructive'
                            }`}
                          >
                            {productStatus}
                          </Badge>;
                        })()}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex space-x-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleEditProduct(product)}
                            className="gap-1.5 hover:bg-primary hover:text-primary-foreground hover:border-primary"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                            Modifier
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleDeleteProduct(product.id)}
                            className="gap-1.5 hover:bg-destructive hover:text-destructive-foreground hover:border-destructive"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            Supprimer
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Cards */}
            <div className="lg:hidden grid gap-4">
              {paginatedProducts.map((product, index) => (
                <div 
                  key={product.id} 
                  className="group bg-card border border-border/50 rounded-xl p-4 hover:shadow-lg hover:border-primary/30 transition-all duration-300 animate-fade-in"
                  style={{ animationDelay: `${index * 50}ms` }}
                >
                  <div className="flex items-start justify-between mb-3">
                    <div className="min-w-0 flex-1">
                      <h3 className="font-semibold text-foreground truncate group-hover:text-primary transition-colors">{product.name}</h3>
                      <p className="text-xs text-muted-foreground mt-0.5">{product.reference}</p>
                        <Badge variant="secondary" className="mt-2 text-xs">{product.category}</Badge>
                    </div>
                    <Badge 
                      variant="secondary"
                      className={`ml-2 text-xs ${
                        getStockStatus(product.stock, product.alert_threshold) === 'En stock'
                          ? 'bg-success/10 text-success'
                          : getStockStatus(product.stock, product.alert_threshold) === 'Stock bas'
                          ? 'bg-warning/10 text-warning'
                          : 'bg-destructive/10 text-destructive'
                      }`}
                    >
                      {getStockStatus(product.stock, product.alert_threshold)}
                    </Badge>
                  </div>
                  
                  <div className="mb-4 grid grid-cols-2 gap-3 text-sm">
                    <div>
                      <p className="text-muted-foreground">Stock</p>
                      <p className="font-medium text-foreground">{product.stock} {product.unit}</p>
                      <p className="mt-1 text-xs text-muted-foreground">Seuil d’alerte : {product.alert_threshold} {product.unit}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Prix de revient unitaire</p>
                      <p className="font-medium text-foreground">{product.buy_price.toLocaleString('fr-FR', { maximumFractionDigits: 2 })} CFA</p>
                      <p className="mt-1 text-xs text-muted-foreground">Vente : {product.sell_price.toLocaleString('fr-FR', { maximumFractionDigits: 2 })} CFA</p>
                    </div>
                    {(() => {
                      const margin = calculateUnitMargin(product.buy_price, product.sell_price);
                      return <div className="col-span-2 rounded-xl border border-border/70 bg-background/60 p-3">
                        <p className="text-xs text-muted-foreground">Marge estimée par unité</p>
                        <p className={`mt-1 font-semibold ${margin.amount >= 0 ? 'text-success' : 'text-destructive'}`}>
                          {margin.amount.toLocaleString('fr-FR', { maximumFractionDigits: 2 })} CFA · {margin.percentage.toLocaleString('fr-FR', { maximumFractionDigits: 1 })} %
                        </p>
                      </div>;
                    })()}
                  </div>
                  
                  <div className="flex gap-2 pt-3 border-t border-border/50">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleEditProduct(product)}
                      className="flex-1 gap-1.5 text-xs hover:bg-primary hover:text-primary-foreground hover:border-primary"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                      Modifier
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleDeleteProduct(product.id)}
                      className="flex-1 gap-1.5 text-xs hover:bg-destructive hover:text-destructive-foreground hover:border-destructive"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Supprimer
                    </Button>
                  </div>
                </div>
              ))}
            </div>
            
            <PaginationControls
              currentPage={currentPage}
              totalPages={totalPages}
              totalItems={totalItems}
              itemsPerPage={10}
              onPageChange={goToPage}
              hasNextPage={hasNextPage}
              hasPreviousPage={hasPreviousPage}
            />
          </>
        )}
      </div>

      {showProductForm && (
        <ProductForm
          product={selectedProduct}
          onClose={handleCloseProductForm}
        />
      )}

      {showCategoryModal && (
        <CategoryModal onClose={() => setShowCategoryModal(false)} />
      )}

      {showUnitModal && (
        <UnitModal onClose={() => setShowUnitModal(false)} />
      )}
    </div>
  );
};
