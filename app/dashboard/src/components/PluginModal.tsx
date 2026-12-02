import {
  HStack,
  Modal,
  ModalBody,
  ModalCloseButton,
  ModalContent,
  ModalHeader,
  ModalOverlay,
  Text,
} from "@chakra-ui/react";
import { FC } from "react";
import { PluginType } from "types/plugin";
import { getPluginIcon } from "utils/pluginIcons";
import { Icon } from "./Icon";
import { PluginViewContent } from "./PluginViewContent";

type PluginModalProps = {
  isOpen: boolean;
  onClose: () => void;
  plugin: PluginType | null;
};

export const PluginModal: FC<PluginModalProps> = ({ isOpen, onClose, plugin }) => {
  if (!plugin) return null;

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="3xl">
      <ModalOverlay bg="blackAlpha.300" backdropFilter="blur(10px)" />
      <ModalContent mx="3" w="full">
        <ModalHeader pt={6}>
          <HStack gap={2}>
            <Icon color="primary">
              {getPluginIcon(plugin.ui?.icon, 5, "white")}
            </Icon>
            <Text fontWeight="semibold" fontSize="lg">
              {plugin.ui?.title || plugin.name}
            </Text>
          </HStack>
        </ModalHeader>
        <ModalCloseButton mt={3} />
        <ModalBody pb={6}>
          <PluginViewContent plugin={plugin} isModal={true} viewContext="app" />
        </ModalBody>
      </ModalContent>
    </Modal>
  );
};
