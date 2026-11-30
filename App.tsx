import React, { useEffect, useMemo, useState } from 'react';
import { Alert, Modal, Platform, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { DEMO_PRODUCTS, demoApi, type DemoProduct } from './src/services/demoStore';

const colors = { navy: '#17233C', blue: '#2F69FF', light: '#F4F7FB', muted: '#78849A', white: '#FFFFFF', green: '#20B486', orange: '#F59E0B', red: '#EF5B5B' };
const API_URL = process.env.EXPO_PUBLIC_API_URL || (Platform.OS === 'web' ? 'http://localhost:4000/api' : 'http://10.0.2.2:4000/api');
const DEMO_MODE = process.env.EXPO_PUBLIC_DEMO_MODE !== 'false';
const Tab = createBottomTabNavigator();

async function api<T>(path: string, options?: RequestInit): Promise<T> {
  if (DEMO_MODE) return demoApi<T>(path, options);
  const response = await fetch(`${API_URL}${path}`, { ...options, headers: { 'Content-Type': 'application/json', ...(options?.headers || {}) } });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'Request failed');
  return data;
}

type Product = DemoProduct;
type Customer = { id: number; name: string };
type CartItem = { productId: string | number; name: string; qty: number; price: number; stock: number };

function Header({ title, subtitle }: { title: string; subtitle?: string }) {
  return <View style={styles.header}><View><Text style={styles.title}>{title}</Text>{subtitle && <Text style={styles.subtitle}>{subtitle}</Text>}</View><View style={styles.headerActions}>{DEMO_MODE && <Text style={styles.demoBadge}>DEMO</Text>}<TouchableOpacity style={styles.avatar}><Text style={styles.avatarText}>MS</Text></TouchableOpacity></View></View>;
}

function Metric({ label, value, color, detail }: { label: string; value: string; color: string; detail: string }) {
  return <View style={styles.metric}><View style={[styles.metricIcon, { backgroundColor: `${color}18` }]}><View style={[styles.metricDot, { backgroundColor: color }]} /></View><Text style={styles.metricLabel}>{label}</Text><Text style={styles.metricValue}>{value}</Text><Text style={styles.metricDetail}>{detail}</Text></View>;
}

function Dashboard() {
  const [data,setData]=useState<any>(null);
  const [orders,setOrders]=useState<any[]>([]);
  const load=()=>Promise.all([api<any>('/dashboard'),api<any[]>('/orders')]).then(([stats,recent])=>{setData(stats);setOrders(recent)}).catch(error=>Alert.alert('Database unavailable',error.message));
  useEffect(()=>{load()},[]);
  return <SafeAreaView style={styles.page}><ScrollView contentContainerStyle={styles.scroll} refreshControl={undefined}><Header title="Good morning, Maya" subtitle="Store overview"/><View style={styles.metricsRow}><Metric label="Recorded sales" value={`$${Number(data?.orders?.sales||0).toFixed(2)}`} color={colors.blue} detail="Demo order value"/><Metric label="Orders" value={String(data?.orders?.count||0)} color={colors.green} detail="All store orders"/></View><View style={styles.metricsRow}><Metric label="Low stock" value={String(data?.products?.low_stock||0)} color={colors.orange} detail="8 items or fewer"/><Metric label="Customers" value={String(data?.customers?.count||0)} color="#8B5CF6" detail="Registered customers"/></View><View style={styles.sectionHeader}><Text style={styles.sectionTitle}>Recent orders</Text><TouchableOpacity onPress={load}><Text style={styles.link}>Refresh</Text></TouchableOpacity></View>{orders.length?orders.slice(0,8).map(order=><View style={styles.orderRow} key={order.id}><View style={styles.orderAvatar}><Text style={styles.orderInitial}>{String(order.customer_name||'W')[0]}</Text></View><View style={styles.orderInfo}><Text style={styles.orderName}>{order.customer_name||'Walk-in customer'}</Text><Text style={styles.muted}>#ORD-{order.id}</Text></View><View style={styles.orderRight}><Text style={styles.orderName}>${Number(order.total).toFixed(2)}</Text><Text style={[styles.status,{color:colors.orange}]}>{order.status}</Text></View></View>):<Text style={styles.muted}>No orders yet</Text>}</ScrollView></SafeAreaView>;
}

function Inventory({ products, setProducts }: { products: Product[]; setProducts: React.Dispatch<React.SetStateAction<Product[]>> }) {
  const [modal,setModal]=useState(false); const [name,setName]=useState(''); const [sku,setSku]=useState(''); const [price,setPrice]=useState(''); const [stock,setStock]=useState(''); const [query,setQuery]=useState('');
  const load=()=>api<Product[]>('/products').then(setProducts).catch(error=>Alert.alert('Could not load inventory',error.message));
  useEffect(()=>{load()},[]);
  const addProduct=async()=>{if(!name.trim())return Alert.alert('Product name required');try{await api('/products',{method:'POST',body:JSON.stringify({name:name.trim(),sku:sku.trim()||`PR-${Date.now()}`,price:Number(price)||0,stock:Number(stock)||0})});setName('');setSku('');setPrice('');setStock('');setModal(false);load()}catch(error:any){Alert.alert('Could not save product',error.message)}};
  const filtered=products.filter(p=>`${p.name} ${p.sku}`.toLowerCase().includes(query.toLowerCase()));
  return <SafeAreaView style={styles.page}><ScrollView contentContainerStyle={styles.scroll}><Header title="Inventory" subtitle={`${products.length} products in catalog`}/><View style={styles.searchRow}><TextInput value={query} onChangeText={setQuery} placeholder="Search products or SKU" style={styles.search} placeholderTextColor={colors.muted}/><TouchableOpacity style={styles.addButton} onPress={()=>setModal(true)}><Text style={styles.addButtonText}>＋</Text></TouchableOpacity></View>{filtered.map(p=><View style={styles.productRow} key={p.id}><View style={[styles.productImage,{backgroundColor:p.color||'#DCE4F2'}]}><Text style={styles.productInitial}>{p.name[0]}</Text></View><View style={styles.productInfo}><Text style={styles.orderName}>{p.name}</Text><Text style={styles.muted}>{p.sku} · {p.category||'New'}</Text></View><View style={styles.productRight}><Text style={styles.orderName}>${Number(p.price).toFixed(2)}</Text><Text style={[styles.status,{color:Number(p.stock)<=8?colors.red:colors.green}]}>{p.stock} in stock</Text></View></View>)}</ScrollView><Modal visible={modal} transparent animationType="slide"><View style={styles.modalBackdrop}><View style={styles.modalCard}><Text style={styles.modalTitle}>Add product</Text><TextInput style={styles.field} placeholder="Product name" value={name} onChangeText={setName}/><TextInput style={styles.field} placeholder="SKU" value={sku} onChangeText={setSku}/><TextInput style={styles.field} placeholder="Price" keyboardType="decimal-pad" value={price} onChangeText={setPrice}/><TextInput style={styles.field} placeholder="Stock quantity" keyboardType="number-pad" value={stock} onChangeText={setStock}/><View style={styles.modalActions}><TouchableOpacity style={styles.cancelButton} onPress={()=>setModal(false)}><Text>Cancel</Text></TouchableOpacity><TouchableOpacity style={styles.saveButton} onPress={addProduct}><Text style={styles.saveText}>Save product</Text></TouchableOpacity></View></View></View></Modal></SafeAreaView>;
}

function Checkout() {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [category, setCategory] = useState('All');
  const [query, setQuery] = useState('');
  const [available, setAvailable] = useState<Product[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [customerId, setCustomerId] = useState<number | null>(null);
  const load = () => Promise.all([api<Product[]>('/products'), api<Customer[]>('/customers')])
    .then(([products, customerList]) => {
      setAvailable(products);
      setCustomers(customerList);
    })
    .catch(error => Alert.alert('Could not load checkout data', error.message));
  useEffect(() => { load(); }, []);

  const total = useMemo(() => cart.reduce((sum, item) => sum + item.qty * item.price, 0), [cart]);
  const add = (product: Product) => {
    const current = cart.find(item => item.productId === product.id);
    if (product.stock <= 0) return Alert.alert('Out of stock', `${product.name} is unavailable.`);
    if (current && current.qty >= product.stock) return Alert.alert('Stock limit reached', `Only ${product.stock} ${product.name} available.`);
    const price = Number(product.price);
    setCart(items => current
      ? items.map(item => item.productId === product.id ? { ...item, qty: item.qty + 1 } : item)
      : [...items, { productId: product.id, name: product.name, qty: 1, price, stock: product.stock }]);
  };
  const changeQuantity = (productId: string | number, quantity: number) => {
    setCart(items => quantity <= 0
      ? items.filter(item => item.productId !== productId)
      : items.map(item => item.productId === productId ? { ...item, qty: Math.min(quantity, item.stock) } : item));
  };
  const charge = async () => {
    if (!cart.length) return Alert.alert('Cart is empty');
    try {
      await api('/orders', {
        method: 'POST',
        body: JSON.stringify({
          customerId,
          items: cart.map(item => ({ productId: item.productId, quantity: item.qty, price: item.price })),
        }),
      });
      Alert.alert(
        DEMO_MODE ? 'Demo sale recorded' : 'Sale recorded',
        DEMO_MODE ? `$${total.toFixed(2)} added to demo data. No payment was processed.` : `Sale of $${total.toFixed(2)} recorded.`,
      );
      setCart([]);
      setCustomerId(null);
      load();
    } catch (error: unknown) {
      Alert.alert('Could not record sale', error instanceof Error ? error.message : 'Please try again.');
    }
  };
  const categories = ['All', ...new Set(available.map(product => product.category).filter((value): value is string => Boolean(value)))];
  const visible = available.filter(product =>
    (category === 'All' || product.category === category) &&
    `${product.name} ${product.sku}`.toLowerCase().includes(query.trim().toLowerCase()),
  );

  return (
    <SafeAreaView style={styles.page}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Header title="Point of sale" subtitle="Build a sale and record it" />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Search products or SKU"
          placeholderTextColor={colors.muted}
          style={styles.fullSearch}
          accessibilityLabel="Search checkout products"
        />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categoryRow}>
          {categories.map(value => (
            <TouchableOpacity
              key={value}
              onPress={() => setCategory(value)}
              style={[styles.chip, value === category && styles.chipActive]}
              accessibilityRole="button"
              accessibilityState={{ selected: value === category }}
            >
              <Text style={[styles.chipText, value === category && styles.chipTextActive]}>{value}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
        <View style={styles.checkoutGrid}>
          {visible.map(product => (
            <TouchableOpacity
              key={product.id}
              style={[styles.checkoutProduct, product.stock <= 0 && styles.checkoutProductUnavailable]}
              onPress={() => add(product)}
              disabled={product.stock <= 0}
              accessibilityRole="button"
              accessibilityLabel={`${product.name}, $${Number(product.price).toFixed(2)}, ${product.stock} in stock`}
            >
              <View style={[styles.checkoutImage, { backgroundColor: product.color || '#DCE4F2' }]}>
                <Text style={styles.productInitial}>{product.name[0]}</Text>
              </View>
              <Text style={styles.checkoutName}>{product.name}</Text>
              <Text style={styles.checkoutPrice}>${Number(product.price).toFixed(2)}</Text>
              <Text style={[styles.productStock, product.stock <= 8 && { color: colors.orange }]}>
                {product.stock > 0 ? `${product.stock} in stock` : 'Out of stock'}
              </Text>
            </TouchableOpacity>
          ))}
          {!visible.length && <Text style={styles.muted}>No products match your search.</Text>}
        </View>
        <View style={styles.cartCard}>
          <Text style={styles.sectionTitle}>Customer</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categoryRow}>
            <TouchableOpacity
              onPress={() => setCustomerId(null)}
              style={[styles.chip, customerId === null && styles.chipActive]}
              accessibilityRole="button"
              accessibilityState={{ selected: customerId === null }}
            >
              <Text style={[styles.chipText, customerId === null && styles.chipTextActive]}>Walk-in</Text>
            </TouchableOpacity>
            {customers.map(customer => (
              <TouchableOpacity
                key={customer.id}
                onPress={() => setCustomerId(customer.id)}
                style={[styles.chip, customerId === customer.id && styles.chipActive]}
                accessibilityRole="button"
                accessibilityState={{ selected: customerId === customer.id }}
              >
                <Text style={[styles.chipText, customerId === customer.id && styles.chipTextActive]}>{customer.name}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
          <Text style={styles.sectionTitle}>Current sale</Text>
          {cart.length ? cart.map(item => (
            <View key={item.productId} style={styles.cartRow}>
              <View style={styles.cartInfo}>
                <Text style={styles.cartName}>{item.name}</Text>
                <Text style={styles.muted}>${item.price.toFixed(2)} each</Text>
              </View>
              <View style={styles.quantityControls}>
                <TouchableOpacity
                  onPress={() => changeQuantity(item.productId, item.qty - 1)}
                  style={styles.quantityButton}
                  accessibilityRole="button"
                  accessibilityLabel={`Remove one ${item.name}`}
                >
                  <Text style={styles.quantityButtonText}>−</Text>
                </TouchableOpacity>
                <Text style={styles.quantityValue}>{item.qty}</Text>
                <TouchableOpacity
                  onPress={() => changeQuantity(item.productId, item.qty + 1)}
                  style={styles.quantityButton}
                  disabled={item.qty >= item.stock}
                  accessibilityRole="button"
                  accessibilityLabel={`Add one ${item.name}`}
                >
                  <Text style={styles.quantityButtonText}>＋</Text>
                </TouchableOpacity>
              </View>
              <Text style={styles.orderName}>${(item.qty * item.price).toFixed(2)}</Text>
            </View>
          )) : <Text style={styles.muted}>Tap a product to add it.</Text>}
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Total</Text>
            <Text style={styles.totalValue}>${total.toFixed(2)}</Text>
          </View>
          <TouchableOpacity
            style={[styles.payButton, !cart.length && styles.payButtonDisabled]}
            onPress={charge}
            disabled={!cart.length}
            accessibilityRole="button"
          >
            <Text style={styles.payText}>{DEMO_MODE ? 'Record demo sale' : 'Record sale'} · ${total.toFixed(2)}</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function Customers() {
  const [customers,setCustomers]=useState<any[]>([]); const [query,setQuery]=useState(''); const [modal,setModal]=useState(false); const [name,setName]=useState(''); const [email,setEmail]=useState('');
  const load=()=>api<any[]>('/customers').then(setCustomers).catch(error=>Alert.alert('Could not load customers',error.message));
  useEffect(()=>{load()},[]);
  const add=async()=>{if(!name.trim()||!email.trim())return Alert.alert('Name and email required');try{await api('/customers',{method:'POST',body:JSON.stringify({name,email})});setName('');setEmail('');setModal(false);load()}catch(error:any){Alert.alert('Could not add customer',error.message)}};
  const visible=customers.filter(c=>`${c.name} ${c.email}`.toLowerCase().includes(query.toLowerCase()));
  return <SafeAreaView style={styles.page}><ScrollView contentContainerStyle={styles.scroll}><Header title="Customers" subtitle={`${customers.length} registered customers`}/><View style={styles.searchRow}><TextInput value={query} onChangeText={setQuery} placeholder="Search customers" style={styles.search} placeholderTextColor={colors.muted}/><TouchableOpacity style={styles.addButton} onPress={()=>setModal(true)}><Text style={styles.addButtonText}>＋</Text></TouchableOpacity></View>{visible.map((c,i)=><View style={styles.orderRow} key={c.id}><View style={[styles.orderAvatar,{backgroundColor:['#DFE8FF','#FCE7D3','#DDF4E9','#EADFFC'][i%4]}]}><Text style={styles.orderInitial}>{c.name[0]}</Text></View><View style={styles.orderInfo}><Text style={styles.orderName}>{c.name}</Text><Text style={styles.muted}>{c.email}</Text></View><View style={styles.orderRight}><Text style={styles.orderName}>${Number(c.total_spent||0).toFixed(2)}</Text><Text style={styles.muted}>{c.order_count||0} orders</Text></View></View>)}</ScrollView><Modal visible={modal} transparent animationType="slide"><View style={styles.modalBackdrop}><View style={styles.modalCard}><Text style={styles.modalTitle}>Add customer</Text><TextInput style={styles.field} placeholder="Customer name" value={name} onChangeText={setName}/><TextInput style={styles.field} placeholder="Email address" autoCapitalize="none" keyboardType="email-address" value={email} onChangeText={setEmail}/><View style={styles.modalActions}><TouchableOpacity style={styles.cancelButton} onPress={()=>setModal(false)}><Text>Cancel</Text></TouchableOpacity><TouchableOpacity style={styles.saveButton} onPress={add}><Text style={styles.saveText}>Save customer</Text></TouchableOpacity></View></View></View></Modal></SafeAreaView>;
}

function Operations() {
  const [orders,setOrders]=useState<any[]>([]); const [dashboard,setDashboard]=useState<any>(null);
  const [suppliers,setSuppliers]=useState<any[]>([]); const [purchases,setPurchases]=useState<any[]>([]);
  const [supplierModal,setSupplierModal]=useState(false); const [purchaseModal,setPurchaseModal]=useState(false);
  const [supplierName,setSupplierName]=useState(''); const [supplierEmail,setSupplierEmail]=useState(''); const [supplierPhone,setSupplierPhone]=useState('');
  const [purchaseSupplierId,setPurchaseSupplierId]=useState(''); const [purchaseTotal,setPurchaseTotal]=useState('');
  const load=()=>Promise.all([api<any[]>('/orders'),api<any>('/dashboard'),api<any[]>('/suppliers'),api<any[]>('/purchases')]).then(([recent,stats,vendors,receipts])=>{setOrders(recent);setDashboard(stats);setSuppliers(vendors);setPurchases(receipts)}).catch(error=>Alert.alert('Could not load operations',error.message));
  useEffect(()=>{load()},[]);
  const addSupplier=async()=>{if(!supplierName.trim())return Alert.alert('Supplier name required');try{await api('/suppliers',{method:'POST',body:JSON.stringify({name:supplierName,email:supplierEmail,phone:supplierPhone})});setSupplierName('');setSupplierEmail('');setSupplierPhone('');setSupplierModal(false);load()}catch(error:any){Alert.alert('Could not save supplier',error.message)}};
  const addPurchase=async()=>{const total=Number(purchaseTotal);if(!purchaseSupplierId)return Alert.alert('Choose a supplier');if(!purchaseTotal.trim()||!Number.isFinite(total)||total<0)return Alert.alert('Enter a valid purchase total');try{await api('/purchases',{method:'POST',body:JSON.stringify({supplierId:Number(purchaseSupplierId),total})});setPurchaseTotal('');setPurchaseModal(false);load()}catch(error:any){Alert.alert('Could not save purchase',error.message)}};
  return <SafeAreaView style={styles.page}><ScrollView contentContainerStyle={styles.scroll}><Header title="Orders & suppliers" subtitle="Purchasing and order overview"/><View style={styles.metricsRow}><Metric label="Orders" value={String(dashboard?.orders?.count||0)} color={colors.blue} detail={`$${Number(dashboard?.orders?.sales||0).toFixed(2)} recorded`}/><Metric label="Suppliers" value={String(suppliers.length)} color={colors.green} detail="Supplier directory"/></View><View style={styles.sectionHeader}><Text style={styles.sectionTitle}>Suppliers</Text><TouchableOpacity style={styles.smallAdd} onPress={()=>setSupplierModal(true)}><Text style={styles.saveText}>Add supplier</Text></TouchableOpacity></View>{suppliers.map(supplier=><View style={styles.orderRow} key={supplier.id}><View style={[styles.orderAvatar,{backgroundColor:'#DDF4E9'}]}><Text style={styles.orderInitial}>{String(supplier.name||'S')[0]}</Text></View><View style={styles.orderInfo}><Text style={styles.orderName}>{supplier.name}</Text><Text style={styles.muted}>{supplier.email||supplier.phone||'No contact details'}</Text></View></View>)}<View style={styles.sectionHeader}><Text style={styles.sectionTitle}>Purchases</Text><TouchableOpacity style={styles.smallAdd} onPress={()=>{if(!suppliers.length)return Alert.alert('Add a supplier first');setPurchaseSupplierId(String(suppliers[0].id));setPurchaseModal(true)}}><Text style={styles.saveText}>New purchase</Text></TouchableOpacity></View>{purchases.length?purchases.map(purchase=><View style={styles.orderRow} key={purchase.id}><View style={[styles.orderAvatar,{backgroundColor:'#FCE7D3'}]}><Text style={styles.orderInitial}>P</Text></View><View style={styles.orderInfo}><Text style={styles.orderName}>{purchase.supplier_name||'Supplier purchase'}</Text><Text style={styles.muted}>Purchase #{purchase.id} · {purchase.status}</Text></View><View style={styles.orderRight}><Text style={styles.orderName}>${Number(purchase.total).toFixed(2)}</Text></View></View>):<Text style={styles.muted}>No purchases yet</Text>}<View style={styles.sectionHeader}><Text style={styles.sectionTitle}>Order activity</Text><TouchableOpacity onPress={load}><Text style={styles.link}>Refresh</Text></TouchableOpacity></View>{orders.length?orders.map(order=><View style={styles.orderRow} key={order.id}><View style={[styles.orderAvatar,{backgroundColor:'#DFE8FF'}]}><Text style={styles.orderInitial}>O</Text></View><View style={styles.orderInfo}><Text style={styles.orderName}>Order #ORD-{order.id}</Text><Text style={styles.muted}>{order.customer_name||'Walk-in customer'}</Text></View><View style={styles.orderRight}><Text style={styles.orderName}>${Number(order.total).toFixed(2)}</Text><Text style={styles.muted}>{order.status}</Text></View></View>):<Text style={styles.muted}>No orders yet</Text>}</ScrollView><Modal visible={supplierModal} transparent animationType="slide"><View style={styles.modalBackdrop}><View style={styles.modalCard}><Text style={styles.modalTitle}>Add supplier</Text><TextInput style={styles.field} placeholder="Supplier name" value={supplierName} onChangeText={setSupplierName}/><TextInput style={styles.field} placeholder="Email (optional)" autoCapitalize="none" keyboardType="email-address" value={supplierEmail} onChangeText={setSupplierEmail}/><TextInput style={styles.field} placeholder="Phone (optional)" keyboardType="phone-pad" value={supplierPhone} onChangeText={setSupplierPhone}/><View style={styles.modalActions}><TouchableOpacity style={styles.cancelButton} onPress={()=>setSupplierModal(false)}><Text>Cancel</Text></TouchableOpacity><TouchableOpacity style={styles.saveButton} onPress={addSupplier}><Text style={styles.saveText}>Save supplier</Text></TouchableOpacity></View></View></View></Modal><Modal visible={purchaseModal} transparent animationType="slide"><View style={styles.modalBackdrop}><View style={styles.modalCard}><Text style={styles.modalTitle}>New purchase</Text><Text style={styles.muted}>Supplier: {suppliers.find(supplier=>String(supplier.id)===purchaseSupplierId)?.name}</Text><TextInput style={styles.field} placeholder="Purchase total" keyboardType="decimal-pad" value={purchaseTotal} onChangeText={setPurchaseTotal}/><View style={styles.modalActions}><TouchableOpacity style={styles.cancelButton} onPress={()=>setPurchaseModal(false)}><Text>Cancel</Text></TouchableOpacity><TouchableOpacity style={styles.saveButton} onPress={addPurchase}><Text style={styles.saveText}>Save purchase</Text></TouchableOpacity></View></View></View></Modal></SafeAreaView>;
}

function Reports() {
  const [dashboard,setDashboard]=useState<any>(null);
  useEffect(()=>{api<any>('/dashboard').then(setDashboard).catch(error=>Alert.alert('Could not load reports',error.message))},[]);
  const sales=Number(dashboard?.orders?.sales||0); const count=Number(dashboard?.orders?.count||0); const average=count?sales/count:0;
  return <SafeAreaView style={styles.page}><ScrollView contentContainerStyle={styles.scroll}><Header title="Reports" subtitle="Recorded order summary"/><View style={styles.reportCard}><View style={styles.sectionHeader}><View><Text style={styles.muted}>Recorded order value</Text><Text style={styles.reportValue}>${sales.toFixed(2)}</Text></View></View></View><View style={styles.metricsRow}><Metric label="Order value" value={`$${sales.toFixed(2)}`} color={colors.green} detail="Recorded orders"/><Metric label="Avg. order" value={`$${average.toFixed(2)}`} color="#8B5CF6" detail={`${count} total orders`}/></View></ScrollView></SafeAreaView>;
}

export default function App() {
  const [loggedIn,setLoggedIn]=useState(false); const [products,setProducts]=useState<Product[]>(DEMO_PRODUCTS);
  const signIn=()=>setLoggedIn(true);
  if (!loggedIn) return <SafeAreaProvider><SafeAreaView style={styles.loginPage}><StatusBar style="dark"/><View style={styles.brandMark}><Text style={styles.brandText}>M</Text></View><Text style={styles.loginTitle}>Marlow Boutique</Text><Text style={styles.loginSubtitle}>{DEMO_MODE?'Store management · Local demo':'Store management · Local API preview'}</Text><View style={styles.loginCard}><Text style={styles.demoNotice}>{DEMO_MODE?'Demo access only. This does not authenticate a real account or process payments.':'API preview only. The server has no authentication; do not expose it publicly.'}</Text><TouchableOpacity style={styles.payButton} onPress={signIn}><Text style={styles.payText}>{DEMO_MODE?'Continue in demo':'Open API preview'}</Text></TouchableOpacity></View></SafeAreaView></SafeAreaProvider>;
  return <SafeAreaProvider><NavigationContainer><StatusBar style="dark"/><Tab.Navigator screenOptions={({route})=>({headerShown:false,tabBarStyle:styles.tabBar,tabBarActiveTintColor:colors.blue,tabBarInactiveTintColor:colors.muted,tabBarIcon:()=> <Text style={{fontSize:17}}>{['⌂','▦','＋','♙','↗','▥'][['Dashboard','Inventory','Checkout','Customers','Operations','Reports'].indexOf(route.name)]}</Text>})}><Tab.Screen name="Dashboard" component={Dashboard}/><Tab.Screen name="Inventory">{props=><Inventory {...props} products={products} setProducts={setProducts}/>}</Tab.Screen><Tab.Screen name="Checkout" component={Checkout}/><Tab.Screen name="Customers" component={Customers}/><Tab.Screen name="Operations" component={Operations}/><Tab.Screen name="Reports" component={Reports}/></Tab.Navigator></NavigationContainer></SafeAreaProvider>;
}

const styles=StyleSheet.create({page:{flex:1,backgroundColor:colors.light},scroll:{padding:18,paddingBottom:32},header:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',marginBottom:20,marginTop:4},headerActions:{flexDirection:'row',alignItems:'center',gap:10},demoBadge:{fontSize:10,fontWeight:'800',color:colors.blue,backgroundColor:'#E7EEFF',paddingHorizontal:9,paddingVertical:6,borderRadius:10},demoNotice:{color:colors.muted,fontSize:13,lineHeight:19,marginBottom:12},title:{fontSize:24,fontWeight:'800',color:colors.navy},subtitle:{fontSize:13,color:colors.muted,marginTop:4},avatar:{width:42,height:42,borderRadius:21,backgroundColor:'#DDE5F4',alignItems:'center',justifyContent:'center'},avatarText:{color:colors.navy,fontWeight:'800'},metricsRow:{flexDirection:'row',gap:12,marginBottom:12},metric:{flex:1,backgroundColor:colors.white,borderRadius:16,padding:14,minHeight:132},metricIcon:{width:34,height:34,borderRadius:17,alignItems:'center',justifyContent:'center',marginBottom:10},metricDot:{width:10,height:10,borderRadius:5},metricLabel:{color:colors.muted,fontSize:12},metricValue:{color:colors.navy,fontSize:23,fontWeight:'800',marginTop:5},metricDetail:{color:colors.muted,fontSize:10,marginTop:5},sectionHeader:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',marginTop:14,marginBottom:8},sectionTitle:{fontSize:17,fontWeight:'800',color:colors.navy},link:{color:colors.blue,fontWeight:'700'},orderRow:{flexDirection:'row',alignItems:'center',backgroundColor:colors.white,padding:12,borderRadius:14,marginBottom:8},orderAvatar:{width:42,height:42,borderRadius:21,alignItems:'center',justifyContent:'center'},orderInitial:{color:colors.navy,fontWeight:'800'},orderInfo:{flex:1,paddingHorizontal:10},orderRight:{alignItems:'flex-end'},orderName:{color:colors.navy,fontWeight:'700',fontSize:13},muted:{color:colors.muted,fontSize:11,marginTop:3},status:{fontSize:11,fontWeight:'700',marginTop:4},searchRow:{flexDirection:'row',gap:8,marginBottom:12},search:{flex:1,height:48,borderRadius:12,backgroundColor:colors.white,paddingHorizontal:14},fullSearch:{height:48,borderRadius:12,backgroundColor:colors.white,paddingHorizontal:14,marginBottom:12},addButton:{width:48,height:48,borderRadius:12,backgroundColor:colors.blue,alignItems:'center',justifyContent:'center'},addButtonText:{color:colors.white,fontSize:24},productRow:{flexDirection:'row',alignItems:'center',backgroundColor:colors.white,borderRadius:14,padding:10,marginBottom:8},productImage:{width:52,height:52,borderRadius:10,alignItems:'center',justifyContent:'center'},productInitial:{color:colors.navy,fontSize:20,fontWeight:'800'},productInfo:{flex:1,paddingHorizontal:10},productRight:{alignItems:'flex-end'},modalBackdrop:{flex:1,backgroundColor:'rgba(23,35,60,.35)',justifyContent:'flex-end'},modalCard:{backgroundColor:colors.white,borderTopLeftRadius:24,borderTopRightRadius:24,padding:22},modalTitle:{fontSize:20,fontWeight:'800',color:colors.navy,marginBottom:16},field:{height:50,borderWidth:1,borderColor:'#E3E8F0',borderRadius:12,paddingHorizontal:14,marginBottom:12,backgroundColor:colors.white},modalActions:{flexDirection:'row',gap:10,marginTop:4},cancelButton:{flex:1,height:48,borderRadius:12,backgroundColor:colors.light,alignItems:'center',justifyContent:'center'},saveButton:{flex:1,height:48,borderRadius:12,backgroundColor:colors.blue,alignItems:'center',justifyContent:'center'},saveText:{color:colors.white,fontWeight:'800'},categoryRow:{flexDirection:'row',gap:8,marginBottom:14},chip:{paddingHorizontal:12,paddingVertical:8,borderRadius:18,backgroundColor:colors.white},chipActive:{backgroundColor:colors.navy},chipText:{fontSize:12,color:colors.muted},chipTextActive:{color:colors.white},checkoutGrid:{flexDirection:'row',flexWrap:'wrap',justifyContent:'space-between'},checkoutProduct:{width:'48%',backgroundColor:colors.white,borderRadius:14,padding:10,marginBottom:10},checkoutImage:{height:82,borderRadius:10,alignItems:'center',justifyContent:'center',marginBottom:8},checkoutName:{color:colors.navy,fontWeight:'700',fontSize:13},checkoutPrice:{color:colors.blue,fontWeight:'800',marginTop:3},cartCard:{backgroundColor:colors.white,borderRadius:16,padding:16,marginTop:4},cartRow:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:8,marginTop:12},cartInfo:{flex:1},cartName:{color:colors.navy,fontWeight:'700'},quantityControls:{flexDirection:'row',alignItems:'center',gap:8},quantityButton:{width:32,height:32,borderRadius:10,backgroundColor:colors.light,alignItems:'center',justifyContent:'center'},quantityButtonText:{color:colors.navy,fontSize:18,fontWeight:'700'},quantityValue:{minWidth:18,textAlign:'center',color:colors.navy,fontWeight:'700'},productStock:{color:colors.muted,fontSize:11,marginTop:5},checkoutProductUnavailable:{opacity:0.55},payButtonDisabled:{opacity:0.55},totalRow:{borderTopWidth:1,borderTopColor:'#EDF0F5',marginTop:14,paddingTop:12,flexDirection:'row',justifyContent:'space-between'},totalLabel:{color:colors.navy,fontWeight:'800'},totalValue:{color:colors.navy,fontSize:18,fontWeight:'900'},payButton:{height:52,borderRadius:12,backgroundColor:colors.blue,alignItems:'center',justifyContent:'center',marginTop:14},payText:{color:colors.white,fontWeight:'800',fontSize:16},smallAdd:{backgroundColor:colors.blue,paddingHorizontal:14,paddingVertical:9,borderRadius:10},reportCard:{backgroundColor:colors.white,borderRadius:16,padding:16,marginBottom:12},reportValue:{color:colors.navy,fontSize:26,fontWeight:'900',marginTop:3},growth:{color:colors.green,fontWeight:'800'},chart:{height:130,flexDirection:'row',alignItems:'flex-end',justifyContent:'space-around',paddingTop:20},barColumn:{alignItems:'center'},bar:{width:20,borderRadius:5,backgroundColor:colors.blue},barLabel:{fontSize:10,color:colors.muted,marginTop:5},categoryReport:{flexDirection:'row',justifyContent:'space-between',borderTopWidth:1,borderTopColor:'#EDF0F5',paddingVertical:10},tabBar:{height:68,paddingTop:8,paddingBottom:8,borderTopWidth:0,backgroundColor:colors.white},loginPage:{flex:1,backgroundColor:colors.light,alignItems:'center',justifyContent:'center',padding:24},brandMark:{width:68,height:68,borderRadius:34,backgroundColor:colors.navy,alignItems:'center',justifyContent:'center',marginBottom:16},brandText:{color:colors.white,fontSize:32,fontWeight:'900'},loginTitle:{fontSize:26,fontWeight:'900',color:colors.navy},loginSubtitle:{color:colors.muted,marginTop:5,marginBottom:24},loginCard:{width:'100%',backgroundColor:colors.white,borderRadius:18,padding:18}});
