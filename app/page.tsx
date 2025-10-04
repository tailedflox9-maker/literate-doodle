import { CsvConverter } from "@/components/csv-converter"

export default function Home() {
  return (
    <main className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-12 md:py-20">
        <div className="mx-auto max-w-5xl">
          <div className="mb-10 text-center">
            <h1 className="mb-3 text-5xl font-semibold tracking-tight text-foreground md:text-6xl">CSV to JSON</h1>
            <p className="text-xl text-muted-foreground font-normal">Transform your data files instantly</p>
          </div>
          <CsvConverter />
        </div>
      </div>
    </main>
  )
}
