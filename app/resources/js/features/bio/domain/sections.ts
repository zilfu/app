import {
  ContactIcon,
  DropletIcon,
  GlobeIcon,
  LinkIcon,
  PaletteIcon,
  TypeIcon,
  type LucideIcon,
} from "lucide-react";

export type BioSectionId = "links" | "profile" | "theme" | "colours" | "font" | "address";

interface BioSection {
  id: BioSectionId;
  label: string;
  icon: LucideIcon;
}

export const BIO_SECTIONS: { label: string; sections: BioSection[] }[] = [
  {
    label: "Page",
    sections: [
      { id: "links", label: "Links", icon: LinkIcon },
      { id: "profile", label: "Profile", icon: ContactIcon },
    ],
  },
  {
    label: "Look",
    sections: [
      { id: "theme", label: "Theme", icon: PaletteIcon },
      { id: "colours", label: "Colours", icon: DropletIcon },
      { id: "font", label: "Font", icon: TypeIcon },
    ],
  },
  {
    label: "Share",
    sections: [{ id: "address", label: "Address", icon: GlobeIcon }],
  },
];
