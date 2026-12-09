/** @jsxRuntime automatic */
/** @jsxImportSource react */
import { Document, Page, Text, View, renderToBuffer } from "@react-pdf/renderer";

/**
 * "Livro" de exemplo para os testes da biblioteca (M25): duas colunas, título que atravessa a
 * página, marcadores de capítulo e uma página sem texto. Texto inventado — nenhum livro real
 * entra nos testes.
 */
export async function sampleBookPdf(): Promise<Uint8Array> {
  const col = { width: "47%" } as const;
  const doc = (
    <Document title="Livro de Teste 2024">
      <Page
        bookmark={{ title: "Capítulo 1: Começo", fit: true }}
        size="A4"
        style={{ padding: 40, fontSize: 11 }}
      >
        <Text style={{ fontSize: 20, marginBottom: 12 }}>Capítulo 1: Começo da jornada</Text>
        <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
          <View style={col}>
            <Text>Primeira linha da esquerda.</Text>
            <Text>Segunda linha da esquerda.</Text>
            <Text style={{ marginTop: 14 }}>Bola de Fogo</Text>
            <Text>Uma explosão de chamas.</Text>
          </View>
          <View style={col}>
            <Text>Primeira linha da direita.</Text>
            <Text>Segunda linha da direita.</Text>
          </View>
        </View>
      </Page>
      <Page size="A4" style={{ padding: 40, fontSize: 11 }}>
        <Text>Uma página de uma coluna só, com uma linha bem longa que atravessa o meio da folha.</Text>
      </Page>
      <Page size="A4" style={{ padding: 40 }}>
        <View />
      </Page>
      <Page
        bookmark={{ title: "Capítulo 2: Magias", fit: true }}
        size="A4"
        style={{ padding: 40, fontSize: 11 }}
      >
        <Text>Capítulo 2: Magias e espécies</Text>
      </Page>
    </Document>
  );
  return new Uint8Array(await renderToBuffer(doc));
}
