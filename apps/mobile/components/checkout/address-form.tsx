import { useEffect, useRef, useState } from "react";
import { Pressable, View, ActivityIndicator, TextInput } from "react-native";
import { MapPin } from "lucide-react-native";
import {
  COUNTRY_LABELS,
  SHIPPING_COUNTRIES,
  type ShippingCountry,
} from "@deckdealr/shared";
import { Input, Label, Select, Text } from "@/components/ui";
import { useThemeColors } from "@/lib/theme-colors";

type AddressFormProps = {
  fullName: string;
  country: ShippingCountry;
  addressLine: string;
  city: string;
  postcode: string;
  onFullNameChange: (value: string) => void;
  onCountryChange: (country: ShippingCountry) => void;
  onAddressLineChange: (value: string) => void;
  onCityChange: (value: string) => void;
  onPostcodeChange: (value: string) => void;
};

type AddressSuggestion = {
  label: string;
  name: string;
  postcode: string;
  city: string;
};

type AddressApiResponse = {
  features?: {
    properties: AddressSuggestion;
  }[];
};

const ADDRESS_API_URL = "https://api-adresse.data.gouv.fr/search";

/**
 * Mobile shipping address form.
 *
 * For French addresses, uses the same `api-adresse.data.gouv.fr`
 * autocomplete as the web version, but renders the suggestions inline
 * below the input instead of in an absolutely-positioned dropdown
 * (RN doesn't support `position: absolute` overlays cleanly inside
 * a ScrollView). For other countries, falls back to a plain input.
 */
export function AddressForm({
  fullName,
  country,
  addressLine,
  city,
  postcode,
  onFullNameChange,
  onCountryChange,
  onAddressLineChange,
  onCityChange,
  onPostcodeChange,
}: AddressFormProps) {
  const [suggestions, setSuggestions] = useState<AddressSuggestion[]>([]);
  const [isFetching, setIsFetching] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const suppressFetchRef = useRef(false);
  const addressRef = useRef<TextInput>(null);
  const postcodeRef = useRef<TextInput>(null);
  const cityRef = useRef<TextInput>(null);
  const colors = useThemeColors();

  useEffect(() => {
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, []);

  const countryOptions = SHIPPING_COUNTRIES.map((code) => ({
    value: code,
    label: COUNTRY_LABELS[code],
  }));

  function fetchSuggestions(query: string) {
    if (country !== "FR" || query.length < 3) {
      setSuggestions([]);
      return;
    }
    setIsFetching(true);
    const url = `${ADDRESS_API_URL}?q=${encodeURIComponent(query)}&limit=5&type=housenumber&autocomplete=1`;
    fetch(url)
      .then((res) => (res.ok ? res.json() : null))
      .then((data: AddressApiResponse | null) => {
        if (!data?.features) {
          setSuggestions([]);
          return;
        }
        const results: AddressSuggestion[] = data.features.map((f) => ({
          label: f.properties.label,
          name: f.properties.name,
          postcode: f.properties.postcode,
          city: f.properties.city,
        }));
        setSuggestions(results);
      })
      .catch(() => setSuggestions([]))
      .finally(() => setIsFetching(false));
  }

  function handleAddressChange(value: string) {
    onAddressLineChange(value);
    if (suppressFetchRef.current) {
      suppressFetchRef.current = false;
      return;
    }
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => fetchSuggestions(value), 300);
  }

  function handlePickSuggestion(s: AddressSuggestion) {
    suppressFetchRef.current = true;
    onAddressLineChange(s.name);
    onCityChange(s.city);
    onPostcodeChange(s.postcode);
    setSuggestions([]);
  }

  return (
    <View className="gap-3">
      <View className="gap-1.5">
        <Label id="shipping-name-label">Nom complet du destinataire</Label>
        <Input
          inputId="shipping-name"
          labelledBy="shipping-name-label"
          label="Nom complet du destinataire"
          aria-required
          value={fullName}
          onChangeText={onFullNameChange}
          placeholder="Prénom Nom"
          autoComplete="name"
          textContentType="name"
          returnKeyType="next"
          blurOnSubmit={false}
          onSubmitEditing={() => addressRef.current?.focus()}
        />
      </View>

      <View className="gap-1.5">
        <Label id="shipping-country-label">Pays</Label>
        <Select
          selectId="shipping-country"
          labelledBy="shipping-country-label"
          accessibilityLabel="Pays de livraison"
          accessibilityHint="Ouvre la liste des pays disponibles."
          value={country}
          onValueChange={(v) => onCountryChange(v as ShippingCountry)}
          options={countryOptions}
          title="Pays"
        />
      </View>

      <View className="gap-1.5">
        <Label id="shipping-address-label">Adresse</Label>
        <View className="relative">
          <Input
            ref={addressRef}
            inputId="shipping-address"
            labelledBy="shipping-address-label"
            label="Adresse"
            hint={
              country === "FR"
                ? "Saisis au moins 3 caractères pour afficher des suggestions."
                : undefined
            }
            aria-required
            value={addressLine}
            onChangeText={handleAddressChange}
            placeholder="12 rue de la Pokéball"
            autoComplete="street-address"
            returnKeyType="next"
            blurOnSubmit={false}
            onSubmitEditing={() => postcodeRef.current?.focus()}
            accessibilityState={{ busy: isFetching }}
          />
          {isFetching ? (
            <View className="absolute right-3 top-3.5">
              <ActivityIndicator size="small" color={colors.mutedForeground} />
            </View>
          ) : null}
        </View>

        {suggestions.length > 0 ? (
          <View className="overflow-hidden rounded-xl border border-border bg-card">
            {suggestions.map((s) => (
              <Pressable
                key={s.label}
                onPress={() => handlePickSuggestion(s)}
                accessibilityRole="button"
                accessibilityLabel={s.label}
                accessibilityHint="Remplit l’adresse, la ville et le code postal."
                className="min-h-12 flex-row items-center gap-2.5 px-3 py-3 active:bg-muted"
              >
                <MapPin size={16} color={colors.mutedForeground} />
                <Text className="flex-1 text-sm" numberOfLines={1}>
                  {s.label}
                </Text>
              </Pressable>
            ))}
          </View>
        ) : null}
      </View>

      <View className="flex-row gap-3">
        <View className="flex-1 gap-1.5">
          <Label id="shipping-postcode-label">Code postal</Label>
          <Input
            ref={postcodeRef}
            inputId="shipping-postcode"
            labelledBy="shipping-postcode-label"
            label="Code postal"
            aria-required
            value={postcode}
            onChangeText={onPostcodeChange}
            placeholder="75001"
            keyboardType="number-pad"
            autoComplete="postal-code"
            returnKeyType="next"
            blurOnSubmit={false}
            onSubmitEditing={() => cityRef.current?.focus()}
          />
        </View>
        <View className="flex-1 gap-1.5">
          <Label id="shipping-city-label">Ville</Label>
          <Input
            ref={cityRef}
            inputId="shipping-city"
            labelledBy="shipping-city-label"
            label="Ville"
            aria-required
            value={city}
            onChangeText={onCityChange}
            placeholder="Paris"
            autoComplete="postal-address-locality"
            returnKeyType="done"
          />
        </View>
      </View>
    </View>
  );
}
