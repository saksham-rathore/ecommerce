import { Image } from 'expo-image';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ArrowLeft, ChevronDown, ChevronRight, Heart, Share2, X } from 'lucide-react-native';
import React, { useEffect, useRef, useState } from 'react';
import { Alert, Linking, NativeScrollEvent, NativeSyntheticEvent, Pressable, ScrollView, Share, useWindowDimensions, View } from 'react-native';
import type { ScrollViewInstance } from 'react-native';
import Animated, { FadeInDown, LinearTransition } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AnimatedPressable } from '@/components/AnimatedPressable';
import { EditorialIcon } from '@/components/EditorialIcon';
import { StoreFooter } from '@/components/StoreFooter';
import { Text } from '@/components/AppText';
import { PRODUCTS } from '@/data/catalog';
import { useCatalogStore } from '@/store/useCatalogStore';
import { STANDARD_DELIVERY_DAYS, STANDARD_SHIPPING_FEE, useStore } from '@/store/useStore';
import { useToastStore } from '@/store/useToastStore';
import { formatCurrency } from '@/utils/format';
import { baseSizeForProduct, originalPriceForSize, priceForSize } from '@/utils/pricing';
import { colorForImageIndex, imageForColor, imageIndexForColor } from '@/utils/productVariants';
import { productWhatsAppUrl } from '@/utils/whatsapp';

export default function ProductDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width: deviceWidth } = useWindowDimensions();
  const galleryWidth = Math.min(deviceWidth, 430);
  const products = useCatalogStore((state) => state.products);
  const loading = useCatalogStore((state) => state.loading);
  const found = products.find((item) => item.id === id);
  const product = found ?? PRODUCTS[0];
  const wishlist = useStore((state) => state.wishlist);
  const toggleWishlist = useStore((state) => state.toggleWishlist);
  const addToBag = useStore((state) => state.addToBag);
  const recordView = useStore((state) => state.recordView);
  const showToast = useToastStore((state) => state.showToast);
  const [size, setSize] = useState(baseSizeForProduct(product));
  const [colorName, setColorName] = useState(product.colors[0].name);
  const [imageIndex, setImageIndex] = useState(0);
  const galleryRef = useRef<ScrollViewInstance>(null);
  const [descriptionOpen, setDescriptionOpen] = useState(false);
  const [deliveryOpen, setDeliveryOpen] = useState(false);
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);
  const [buying, setBuying] = useState(false);
  useEffect(() => {
    if (!found) return;
    setSize(baseSizeForProduct(found));
    setColorName(found.colors[0].name);
    setImageIndex(0);
    recordView(found.id);
  }, [found?.id, recordView]);
  const selectedColor = product.colors.find((item) => item.name === colorName) ?? product.colors[0];
  const price = priceForSize(product, size);
  const regularPrice = originalPriceForSize(product, size);
  const delivery = product.deliveryCharge ?? STANDARD_SHIPPING_FEE;
  const deliveryDays = product.deliveryDays ?? STANDARD_DELIVERY_DAYS;
  const onGalleryScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const nextImage = Math.round(event.nativeEvent.contentOffset.x / galleryWidth);
    setImageIndex(nextImage);
    const nextColor = colorForImageIndex(product, nextImage);
    if (nextColor) setColorName(nextColor);
  };
  const selectColor = (name: string) => {
    setColorName(name);
    const nextImage = imageIndexForColor(product, name);
    setImageIndex(nextImage);
    galleryRef.current?.scrollTo({ x: nextImage * galleryWidth, animated: true });
  };
  const buy = async () => {
    if (buying) return;
    setBuying(true);
    try { await Linking.openURL(productWhatsAppUrl(product, size, selectedColor)); }
    catch { Alert.alert('WhatsApp unavailable', 'Open this store on a device with WhatsApp and try again.'); }
    finally { setTimeout(() => setBuying(false), 900); }
  };
  const add = () => {
    addToBag(product, size, selectedColor);
    showToast('Added to bag', `${product.name} · ${size} / ${selectedColor.name}`, imageForColor(product, selectedColor.name));
  };
  const share = async () => {
    try { await Share.share({ message: `${product.name} · ${formatCurrency(price)}\n${typeof window !== 'undefined' ? window.location.href : ''}` }); }
    catch { Alert.alert('Unable to share', 'Please try again.'); }
  };
  if (!found) return <View className="flex-1 bg-white items-center justify-center px-5"><Text className="text-base text-obsidian">{loading ? 'Loading product…' : 'Product not found'}</Text><AnimatedPressable onPress={() => router.back()} className="mt-5 border-b border-obsidian pb-1"><Text className="text-sm text-obsidian">Back to collection</Text></AnimatedPressable></View>;
  return <View className="flex-1 bg-white" style={{ position: 'relative' }}>
    <View style={{ paddingTop: insets.top + 6 }} className="px-4 pb-2 bg-white flex-row items-center justify-between border-b border-hairline">
      <AnimatedPressable onPress={() => router.back()} accessibilityLabel="Back" className="w-11 h-11 justify-center"><ArrowLeft size={21} color="#1A1A1A" strokeWidth={1.5} /></AnimatedPressable>
      <Text className="text-[11px] tracking-[1.8px] text-obsidian font-medium">SS CLOTHING</Text>
      <AnimatedPressable onPress={share} accessibilityLabel="Share product" className="w-11 h-11 items-end justify-center"><Share2 size={19} color="#1A1A1A" strokeWidth={1.5} /></AnimatedPressable>
    </View>
    <ScrollView showsVerticalScrollIndicator={false}>
      <View className="bg-surface-muted">
        <ScrollView ref={galleryRef} horizontal pagingEnabled showsHorizontalScrollIndicator={false} onMomentumScrollEnd={onGalleryScroll}>
          {product.images.map((uri, index) => <Image key={`${product.id}-${index}`} source={{ uri }} style={{ width: galleryWidth, height: galleryWidth * 1.05 }} contentFit="cover" transition={250} />)}
        </ScrollView>
        {product.images.length > 1 && <View className="absolute bottom-4 left-0 right-0 flex-row items-center justify-center gap-1.5">{product.images.map((_, index) => <View key={index} style={{ width: index === imageIndex ? 22 : 6, height: 2, backgroundColor: index === imageIndex ? '#1A1A1A' : '#AFAFAF' }} />)}</View>}
      </View>
      <Animated.View entering={FadeInDown.duration(350)} style={{ paddingHorizontal: 20, paddingTop: 24 }}>
        <View className="flex-row justify-between items-start gap-4">
          <View className="flex-1"><Text className="text-[21px] text-obsidian">{product.name}</Text></View>
          <AnimatedPressable onPress={() => toggleWishlist(product.id)} accessibilityLabel="Save product" className="w-10 h-10 items-end justify-center"><Heart size={20} color={wishlist.includes(product.id) ? '#9B7544' : '#1A1A1A'} fill={wishlist.includes(product.id) ? '#9B7544' : 'transparent'} strokeWidth={1.5} /></AnimatedPressable>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 8 }}>
          <Text style={{ fontSize: 20, color: '#1A1A1A' }}>{formatCurrency(price)}</Text>
          {regularPrice != null && <Text style={{ fontSize: 13, color: '#777777', textDecorationLine: 'line-through' }}>{formatCurrency(regularPrice)}</Text>}
        </View>
        <Text style={{ fontSize: 11, color: '#777777', marginTop: 4 }}>
          {regularPrice != null ? `Offer price for size ${size} · Save ${formatCurrency(regularPrice - price)}` : `Price for size ${size}`}
        </Text>
        <View className="mt-8"><View className="flex-row justify-between items-center mb-3"><Text className="text-xs font-medium text-obsidian">Colours</Text><Text className="text-xs text-obsidian">{selectedColor.name}</Text></View>
          <View className="flex-row flex-wrap gap-2">{product.colors.map((color) => <AnimatedPressable key={color.name} onPress={() => selectColor(color.name)} accessibilityLabel={`Select ${color.name}`} className={`w-[72px] p-1 border ${color.name === selectedColor.name ? 'border-obsidian' : 'border-transparent'}`}><View className="relative"><Image source={{ uri: imageForColor(product, color.name) }} style={{ width: 62, height: 67, backgroundColor: '#F5F5F5' }} contentFit="cover" /><View style={{ width: 17, height: 17, borderRadius: 9, backgroundColor: color.hex, borderWidth: 1, borderColor: '#FFFFFF', position: 'absolute', right: 3, bottom: 3 }} /></View></AnimatedPressable>)}</View>
        </View>
        <View className="mt-6 border-t border-hairline pt-5"><View className="flex-row justify-between items-center mb-3"><Text className="text-xs font-medium text-obsidian">Sizes</Text><AnimatedPressable onPress={() => setSizeGuideOpen(true)}><Text className="text-xs text-ash underline">Size guide</Text></AnimatedPressable></View>
          <View className="flex-row flex-wrap gap-2">{product.sizes.map((option) => <AnimatedPressable key={option} onPress={() => setSize(option)} accessibilityLabel={`Select size ${option}`} className={`min-w-[48px] h-11 px-3 items-center justify-center border ${option === size ? 'border-obsidian' : 'border-hairline bg-[#F8F8F8]'}`}><Text className="text-xs text-obsidian">{option}</Text></AnimatedPressable>)}</View>
        </View>
        <AnimatedPressable onPress={buy} disabled={buying} className="h-14 rounded-full bg-obsidian flex-row items-center justify-center gap-3 mt-9"><EditorialIcon name="whatsapp" size={18} /><Text className="text-sm font-medium text-white">{buying ? 'Opening WhatsApp…' : 'Contact seller on WhatsApp'}</Text></AnimatedPressable>
        <AnimatedPressable onPress={add} className="h-12 items-center justify-center mt-2 border-b border-hairline"><Text className="text-xs text-obsidian underline">Add to bag</Text></AnimatedPressable>
        <Text className="text-xs text-ash leading-5 mt-4">Our seller can help with sizing, availability, delivery and payment. Your selection is included in the message.</Text>
        <Animated.View layout={LinearTransition.duration(220)} className="mt-10">
          <Text className="text-sm text-charcoal leading-6" numberOfLines={descriptionOpen ? undefined : 3}>{product.description}</Text>
          <AnimatedPressable onPress={() => setDescriptionOpen((open) => !open)} className="self-start border-b border-obsidian pb-1 mt-3"><Text className="text-xs text-obsidian">{descriptionOpen ? 'Read Less' : 'Read More'}</Text></AnimatedPressable>
        </Animated.View>
        <View className="mt-7 border-t border-hairline">{product.details.map((detail) => <Text key={detail} className="text-xs text-ash leading-5 mt-2">{detail}</Text>)}</View>
        <AnimatedPressable onPress={() => setDeliveryOpen((open) => !open)} className="py-5 mt-6 border-y border-hairline flex-row items-center justify-between"><Text className="text-sm text-obsidian">Delivery</Text>{deliveryOpen ? <ChevronDown size={18} color="#1A1A1A" /> : <ChevronRight size={18} color="#1A1A1A" />}</AnimatedPressable>
        {deliveryOpen && <View className="py-4"><Text className="text-xs text-charcoal leading-5">Delivery within {deliveryDays} days · {delivery === 0 ? 'Free delivery' : `${formatCurrency(delivery)} per item`}.</Text></View>}
      </Animated.View>
      <StoreFooter />
    </ScrollView>
    {sizeGuideOpen && (
      <View style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, justifyContent: 'flex-end', zIndex: 20 }}>
        <Pressable onPress={() => setSizeGuideOpen(false)} accessibilityLabel="Close size guide" style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: 'rgba(0,0,0,0.4)' }} />
        <Animated.View entering={FadeInDown.duration(220)} style={{ backgroundColor: '#FFFFFF', paddingHorizontal: 20, paddingTop: 20, paddingBottom: Math.max(insets.bottom, 24) }}>
          <View className="flex-row justify-between items-center"><Text className="text-base text-obsidian">Size guide</Text><AnimatedPressable onPress={() => setSizeGuideOpen(false)} accessibilityLabel="Close size guide" className="w-10 h-10 items-end justify-center"><X size={20} color="#1A1A1A" /></AnimatedPressable></View>
          <Text className="text-xs text-ash mt-2">Available sizes · {product.fit}</Text>
          <View className="flex-row flex-wrap gap-2 mt-5">{product.sizes.map((option) => <View key={option} className="border border-hairline min-w-[48px] h-11 px-3 items-center justify-center"><Text className="text-xs text-obsidian">{option}</Text></View>)}</View>
          <Text className="text-xs text-ash leading-5 mt-5">Contact the seller for garment measurements and fit advice.</Text>
        </Animated.View>
      </View>
    )}
  </View>;
}
