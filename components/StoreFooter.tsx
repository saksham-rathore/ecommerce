import { Text } from "@/components/AppText";
import { SocialIcon } from "@/components/SocialIcon";
import { Mail, Minus, Phone, Plus } from "lucide-react-native";
import React, { useState } from "react";
import { Linking, Pressable, View } from "react-native";
import Animated, {
  FadeInDown,
  FadeOutUp,
  LinearTransition,
} from "react-native-reanimated";

const contactLinks = {
  whatsapp:
    "https://wa.me/917999331647?text=Hello%20SS%20Collections%2C%20I%20need%20help.",
  phone: "tel:+917999331647",
  email: "mailto:dr009148@gmail.com",
  instagram: "https://www.instagram.com/ss_girls_collection_esagarh/",
  messenger: "https://m.me/deepak.rathore.447778",
};

function ContactLink({
  label,
  detail,
  url,
  icon,
}: {
  label: string;
  detail: string;
  url: string;
  icon: React.ReactNode;
}) {
  return (
    <Pressable
      onPress={() => void Linking.openURL(url)}
      accessibilityRole="link"
      accessibilityLabel={`${label}: ${detail}`}
      style={{
        minHeight: 54,
        flexDirection: "row",
        alignItems: "center",
        gap: 14,
        paddingVertical: 10,
      }}
    >
      <View style={{ width: 24, alignItems: "center" }}>{icon}</View>
      <View style={{ flex: 1 }}>
        <Text style={{ fontSize: 13, fontWeight: "500", color: "#1A1A1A" }}>
          {label}
        </Text>
        <Text style={{ fontSize: 12, color: "#595959", marginTop: 2 }}>
          {detail}
        </Text>
      </View>
    </Pressable>
  );
}

function SocialLink({
  label,
  url,
  icon,
}: {
  label: string;
  url: string;
  icon: React.ReactNode;
}) {
  return (
    <Pressable
      onPress={() => void Linking.openURL(url)}
      accessibilityRole="link"
      accessibilityLabel={label}
      style={{
        width: 48,
        height: 48,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      {icon}
    </Pressable>
  );
}

export function StoreFooter() {
  const [helpOpen, setHelpOpen] = useState(true);
  const [connectOpen, setConnectOpen] = useState(true);

  return (
    <Animated.View layout={LinearTransition.duration(180)} style={{ width: '100%', backgroundColor: '#FFFFFF', borderTopWidth: 1, borderTopColor: '#E6E6E6', paddingHorizontal: 20, paddingTop: 40, paddingBottom: 48, alignItems: 'center' }}>
      <View style={{ width: '100%', maxWidth: 440 }}>
        <Text style={{ fontSize: 10, letterSpacing: 1.8, color: '#777777', textAlign: 'center' }}>VISIT OUR STORE</Text>
        <Text style={{ fontSize: 19, fontWeight: '500', color: '#1A1A1A', textAlign: 'center', marginTop: 13 }}>SS Clothing</Text>
        <Text style={{ fontSize: 13, fontWeight: '500', lineHeight: 23, color: '#333333', textAlign: 'center', marginTop: 18, marginBottom: 30 }}>
          Near by Guru Mandir, Isagarh{'\n'}
          District Ashok Nagar, M.P. 473335
        </Text>

        <Animated.View
          layout={LinearTransition.duration(240)}
          style={{
            borderTopWidth: 1,
            borderTopColor: "#DCDCDC",
            overflow: "hidden",
          }}
        >
          <Pressable
            onPress={() => setHelpOpen((open) => !open)}
            accessibilityRole="button"
            accessibilityState={{ expanded: helpOpen }}
            style={{
              minHeight: 56,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <Text style={{ fontSize: 14, fontWeight: "500", color: "#1A1A1A" }}>
              Help
            </Text>
            {helpOpen ? (
              <Minus size={17} color="#1A1A1A" strokeWidth={1.4} />
            ) : (
              <Plus size={17} color="#1A1A1A" strokeWidth={1.4} />
            )}
          </Pressable>
          {helpOpen && (
            <Animated.View
              entering={FadeInDown.duration(240)}
              exiting={FadeOutUp.duration(160)}
              style={{ paddingBottom: 18 }}
            >
              <Text
                style={{
                  fontSize: 12,
                  lineHeight: 19,
                  color: "#595959",
                  marginBottom: 8,
                }}
              >
                Questions about an order, size or delivery? Contact the seller.
              </Text>
              <ContactLink
                label="WhatsApp"
                detail="Chat with us"
                url={contactLinks.whatsapp}
                icon={<SocialIcon name="whatsapp" />}
              />
              <ContactLink
                label="Call"
                detail="7999331647"
                url={contactLinks.phone}
                icon={<Phone size={21} color="#1A1A1A" strokeWidth={1.5} />}
              />
              <ContactLink
                label="Email"
                detail="dr009148@gmail.com"
                url={contactLinks.email}
                icon={<Mail size={21} color="#1A1A1A" strokeWidth={1.5} />}
              />
            </Animated.View>
          )}
        </Animated.View>

        <Animated.View
          layout={LinearTransition.duration(240)}
          style={{
            borderTopWidth: 1,
            borderTopColor: "#DCDCDC",
            borderBottomWidth: 1,
            borderBottomColor: "#DCDCDC",
            overflow: "hidden",
          }}
        >
          <Pressable
            onPress={() => setConnectOpen((open) => !open)}
            accessibilityRole="button"
            accessibilityState={{ expanded: connectOpen }}
            style={{
              minHeight: 56,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <Text style={{ fontSize: 14, fontWeight: "500", color: "#1A1A1A" }}>
              Connect
            </Text>
            {connectOpen ? (
              <Minus size={17} color="#1A1A1A" strokeWidth={1.4} />
            ) : (
              <Plus size={17} color="#1A1A1A" strokeWidth={1.4} />
            )}
          </Pressable>
          {connectOpen && (
            <Animated.View
              entering={FadeInDown.duration(240)}
              exiting={FadeOutUp.duration(160)}
              style={{ paddingHorizontal: 16, paddingBottom: 24 }}
            >
              <Text style={{ fontSize: 13, lineHeight: 21, color: "#1A1A1A" }}>
                Follow SS Collections for new arrivals and collection updates.
                You can also message us directly.
              </Text>
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 14,
                  marginTop: 32,
                }}
              >
                <SocialLink
                  label="Instagram: @ss_girls_collection_esagarh"
                  url={contactLinks.instagram}
                  icon={<SocialIcon name="instagram" size={22} />}
                />
                <SocialLink
                  label="Messenger: @deepak.rathore.447778"
                  url={contactLinks.messenger}
                  icon={<SocialIcon name="messenger" size={22} />}
                />
                <SocialLink
                  label="WhatsApp: 7999331647"
                  url={contactLinks.whatsapp}
                  icon={<SocialIcon name="whatsapp" size={22} />}
                />
                <SocialLink
                  label="Email: dr009148@gmail.com"
                  url={contactLinks.email}
                  icon={<Mail size={22} color="#1A1A1A" strokeWidth={1.5} />}
                />
              </View>
            </Animated.View>
          )}
        </Animated.View>
      </View>
    </Animated.View>
  );
}
