import type { Metadata } from "next";
import { StaticPage } from "@/components/StaticPage";

export const metadata: Metadata = { title: "Size guide" };

const SIZES = ["S", "M", "L", "XL", "XXL"];

function Table({ caption }: { caption: string }) {
  return (
    <div className="mb-6 overflow-x-auto">
      <table className="w-full min-w-[420px] border-collapse text-left text-sm">
        <caption className="label mb-2 text-left">{caption}</caption>
        <thead>
          <tr className="border-b border-ink">
            <th scope="col" className="py-2 pr-4">
              Size
            </th>
            <th scope="col" className="py-2 pr-4">
              Chest width (cm)
            </th>
            <th scope="col" className="py-2">
              Body length (cm)
            </th>
          </tr>
        </thead>
        <tbody>
          {SIZES.map((s) => (
            <tr key={s} className="border-b border-line">
              <th scope="row" className="py-2 pr-4 font-medium">
                {s}
              </th>
              <td className="py-2 pr-4">[tbc]</td>
              <td className="py-2">[tbc]</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function SizeGuidePage() {
  return (
    <StaticPage title="Size guide" draft>
      <p>Measurements are of the garment laid flat. Compare them with a tee or hoodie you already own and like the fit of.</p>
      <h2>How to measure</h2>
      <ul>
        <li>Chest width: across the front, from armpit seam to armpit seam.</li>
        <li>Body length: from the highest point of the shoulder to the bottom hem.</li>
      </ul>
      <h2>Tees</h2>
      <Table caption="Tee measurements" />
      <h2>Hoodies</h2>
      <Table caption="Hoodie measurements" />
      <p>Between sizes? [Add fit advice, for example whether the garments run true to size.]</p>
    </StaticPage>
  );
}
