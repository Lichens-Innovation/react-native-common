import { useCallback, useMemo, useState, type FunctionComponent } from 'react';
import { StyleSheet, View } from 'react-native';
import { FAB } from 'react-native-paper';
import { useAppTheme } from '../../theme';
import { CameraFullModal } from './camera-full-modal';
import { ObjectThumbnailHorizontalList } from './object-thumbnail-hozirontal-list';
import type { ViewerFabAction } from './media-viewer-modal';

interface CameraAndThumbnailsProps {
  uris: string[];
  disabled?: boolean;
  readonly?: boolean;
  handleObjectRemove: (uuid: string) => void;
  handleObjectsTaken: (newUris: string[]) => void;
  allowMultipleSelection?: boolean;
  enableVideo?: boolean;
  /** Forwarded to the gallery: an optional per-uri action for the fullscreen viewer. */
  getFabAction?: (uri: string) => ViewerFabAction | null;
}

interface CameraModalData {
  visible: boolean;
  mode: 'image' | 'video';
}

// Widget for displaying a gallery of images and videos with the ability to add new ones using the camera and remove existing ones. The value is expected to be an array of uris pointing to the media files. (uris for rendering, but in the real formData the object_uuids should be used)
export const CameraAndThumbnails: FunctionComponent<CameraAndThumbnailsProps> = ({
  uris,
  disabled,
  readonly,
  handleObjectRemove,
  handleObjectsTaken,
  allowMultipleSelection,
  enableVideo,
  getFabAction,
}) => {
  const styles = useStyles();
  const theme = useAppTheme();
  const off = !!(readonly || disabled);

  const [cameraModal, setCameraModal] = useState<CameraModalData>({
    visible: false,
    mode: 'image',
  });

  const onTakePhoto = useCallback(() => {
    if (readonly || disabled) return;
    setCameraModal({ visible: true, mode: 'image' });
  }, [readonly, disabled]);

  const onTakeVideo = useCallback(() => {
    if (readonly || disabled) return;
    setCameraModal({ visible: true, mode: 'video' });
  }, [readonly, disabled]);

  const onCloseCamera = useCallback(() => setCameraModal({ visible: false, mode: 'image' }), []);

  return (
    <>
      <View style={styles.thumbnailsContainer}>
        <ObjectThumbnailHorizontalList
          onRemovePress={handleObjectRemove}
          uris={uris}
          readonly={readonly || disabled}
          getFabAction={getFabAction}
        />
      </View>
      {/* SPOTD-1425: large rounded squares in primary, like the app's other action buttons (the FABs and
          the Actions tab's scanner). */}
      <View style={styles.actionsRow}>
        <FAB
          icon="camera"
          customSize={56}
          style={off ? undefined : styles.actionButton}
          color={off ? undefined : theme.colors.onPrimary}
          onPress={onTakePhoto}
          disabled={readonly || disabled}
          testID="media-take-photo"
        />

        {enableVideo ? (
          <FAB
            icon="video"
            customSize={56}
            style={off ? undefined : styles.actionButton}
            color={off ? undefined : theme.colors.onPrimary}
            onPress={onTakeVideo}
            disabled={readonly || disabled}
            testID="media-take-video"
          />
        ) : null}
      </View>

      {cameraModal.visible ? (
        <CameraFullModal
          mode={cameraModal.mode}
          onClose={onCloseCamera}
          handleObjectsTaken={handleObjectsTaken}
          allowMultipleSelection={allowMultipleSelection}
        />
      ) : null}
    </>
  );
};

const useStyles = () => {
  const theme = useAppTheme();

  return useMemo(
    () =>
      StyleSheet.create({
        title: {
          marginBottom: theme.spacing(1),
        },
        actionsRow: {
          flexDirection: 'row',
          justifyContent: 'center',
          alignItems: 'center',
          gap: theme.spacing(2),
          marginTop: theme.spacing(1),
        },
        actionButton: {
          backgroundColor: theme.colors.primary,
        },
        thumbnailsContainer: {
          marginHorizontal: theme.spacing(1),
        },
      }),
    [theme]
  );
};
