import * as ImagePicker from 'expo-image-picker';
import { Alert, Image, View } from 'react-native';
import { attachmentPicker } from '../styles/pickers.styles';
import { common } from '../styles/common.styles';
import { Button, Muted } from './ui';

export interface PickedFile {
  uri: string;
  name: string;
  type: string;
}

const MAX_BYTES = 5 * 1024 * 1024; // mismo límite que la API

/** Adjunto opcional: sacar foto con la cámara o elegir una imagen de la galería. */
export function AttachmentPicker({
  file,
  onChange,
}: {
  file: PickedFile | null;
  onChange: (f: PickedFile | null) => void;
}) {
  const accept = (result: ImagePicker.ImagePickerResult) => {
    const asset = result.canceled ? null : result.assets[0];
    if (!asset) return;
    if (asset.fileSize && asset.fileSize > MAX_BYTES) {
      Alert.alert('Archivo muy grande', 'El máximo es 5 MB.');
      return;
    }
    // quality < 1 re-codifica a JPEG: evita HEIC (iOS), que la API no acepta, y reduce el tamaño.
    onChange({ uri: asset.uri, name: asset.fileName ?? `adjunto-${Date.now()}.jpg`, type: 'image/jpeg' });
  };

  const takePhoto = async () => {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) {
      Alert.alert(
        'Permiso de cámara',
        'Habilitá el permiso de cámara en los ajustes del dispositivo para sacar fotos.',
      );
      return;
    }
    accept(await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.7 }));
  };

  const pickFromGallery = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Permiso de galería', 'Habilitá el acceso a fotos en los ajustes del dispositivo.');
      return;
    }
    accept(await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.7 }));
  };

  return (
    <View style={attachmentPicker.wrap}>
      {file ? (
        <>
          <Image source={{ uri: file.uri }} style={attachmentPicker.preview} resizeMode="cover" />
          <Button title="Quitar adjunto" variant="secondary" onPress={() => onChange(null)} />
        </>
      ) : (
        <>
          <Muted>Adjunto opcional (factura o captura, jpg/png, hasta 5 MB)</Muted>
          <View style={common.row}>
            <View style={common.flex1}>
              <Button title="📷 Cámara" variant="secondary" onPress={() => void takePhoto()} />
            </View>
            <View style={common.flex1}>
              <Button title="🖼 Galería" variant="secondary" onPress={() => void pickFromGallery()} />
            </View>
          </View>
        </>
      )}
    </View>
  );
}
