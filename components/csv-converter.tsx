"use client"

import type React from "react"

import { useState, useCallback } from "react"
import { Upload, Download, FileText, CheckCircle2, AlertCircle, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Alert, AlertDescription } from "@/components/ui/alert"

interface ConversionResult {
  json: string
  rowCount: number
  columnCount: number
}

export function CsvConverter() {
  const [file, setFile] = useState<File | null>(null)
  const [csvContent, setCsvContent] = useState<string>("")
  const [result, setResult] = useState<ConversionResult | null>(null)
  const [error, setError] = useState<string>("")
  const [isDragging, setIsDragging] = useState(false)
  const [isProcessing, setIsProcessing] = useState(false)

  const parseCSV = useCallback((csv: string): any[] => {
    const lines: string[] = []
    let currentLine = ""
    let insideQuotes = false

    // Split by lines while respecting quotes
    for (let i = 0; i < csv.length; i++) {
      const char = csv[i]
      const nextChar = csv[i + 1]

      if (char === '"') {
        insideQuotes = !insideQuotes
        currentLine += char
      } else if (char === "\n" && !insideQuotes) {
        if (currentLine.trim()) {
          lines.push(currentLine)
        }
        currentLine = ""
      } else if (char === "\r" && nextChar === "\n" && !insideQuotes) {
        if (currentLine.trim()) {
          lines.push(currentLine)
        }
        currentLine = ""
        i++ // Skip the \n
      } else {
        currentLine += char
      }
    }
    if (currentLine.trim()) {
      lines.push(currentLine)
    }

    if (lines.length === 0) {
      throw new Error("CSV file is empty")
    }

    // Parse a single line respecting quotes
    const parseLine = (line: string): string[] => {
      const result: string[] = []
      let current = ""
      let insideQuotes = false

      for (let i = 0; i < line.length; i++) {
        const char = line[i]
        const nextChar = line[i + 1]

        if (char === '"' && nextChar === '"') {
          // Escaped quote
          current += '"'
          i++
        } else if (char === '"') {
          insideQuotes = !insideQuotes
        } else if (char === "," && !insideQuotes) {
          result.push(current.trim())
          current = ""
        } else {
          current += char
        }
      }
      result.push(current.trim())
      return result
    }

    const headers = parseLine(lines[0]).map((h, index) => {
      // Remove surrounding quotes if present
      let header = h.replace(/^"|"$/g, "").trim()
      // Remove any trailing colons from header names
      header = header.replace(/:+$/g, "").trim()
      // If header is empty, use a placeholder
      return header || `Column_${index + 1}`
    })

    const data: any[] = []
    for (let i = 1; i < lines.length; i++) {
      const values = parseLine(lines[i]).map((v) => v.replace(/^"|"$/g, "").trim())

      if (values.some((v) => v !== "")) {
        // Only process non-empty rows
        const row: any = {}
        headers.forEach((header, index) => {
          const value = values[index] || ""

          if (value === "") {
            return
          }

          // Try to convert to number if it looks like a number
          const numValue = Number(value)
          row[header] = !isNaN(numValue) && value.match(/^-?\d+\.?\d*$/) ? numValue : value
        })

        if (Object.keys(row).length > 0) {
          data.push(row)
        }
      }
    }

    return data
  }, [])

  const handleFileChange = useCallback(
    async (selectedFile: File) => {
      setError("")
      setResult(null)
      setFile(selectedFile)
      setIsProcessing(true)

      try {
        const text = await selectedFile.text()
        setCsvContent(text)

        const parsedData = parseCSV(text)

        const jsonString = JSON.stringify(parsedData, null, 2)

        const columnCount = parsedData.length > 0 ? Object.keys(parsedData[0]).length : 0

        setResult({
          json: jsonString,
          rowCount: parsedData.length,
          columnCount: columnCount,
        })
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to process CSV file")
      } finally {
        setIsProcessing(false)
      }
    },
    [parseCSV],
  )

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault()
      setIsDragging(false)

      const droppedFile = e.dataTransfer.files[0]
      if (droppedFile && (droppedFile.type === "text/csv" || droppedFile.name.endsWith(".csv"))) {
        handleFileChange(droppedFile)
      } else {
        setError("Please drop a valid CSV file")
      }
    },
    [handleFileChange],
  )

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(true)
  }, [])

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
  }, [])

  const downloadJSON = useCallback(() => {
    if (!result) return

    const blob = new Blob([result.json], { type: "application/json" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = file?.name.replace(".csv", ".json") || "converted.json"
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }, [result, file])

  const clearFile = useCallback(() => {
    setFile(null)
    setCsvContent("")
    setResult(null)
    setError("")
  }, [])

  return (
    <div className="space-y-5">
      <Card className="overflow-hidden border border-border bg-card shadow-lg backdrop-blur-xl">
        {/* Traffic lights header */}
        <div className="flex items-center gap-2 border-b border-border bg-gradient-to-b from-white to-gray-50/50 px-4 py-3">
          <div className="flex gap-2">
            <div className="h-3 w-3 rounded-full bg-[#ff5f57]" />
            <div className="h-3 w-3 rounded-full bg-[#febc2e]" />
            <div className="h-3 w-3 rounded-full bg-[#28c840]" />
          </div>
          <div className="flex-1 text-center">
            <span className="text-sm font-medium text-muted-foreground">File Converter</span>
          </div>
          <div className="w-16" /> {/* Spacer for centering */}
        </div>

        {/* Upload area */}
        <div
          onDrop={handleDrop}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          className={`relative p-12 transition-all duration-200 ${
            isDragging ? "bg-primary/5 backdrop-blur-sm" : "bg-white/50"
          }`}
        >
          <input
            type="file"
            accept=".csv"
            onChange={(e) => {
              const selectedFile = e.target.files?.[0]
              if (selectedFile) handleFileChange(selectedFile)
            }}
            className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
            id="file-upload"
          />
          <div className="flex flex-col items-center justify-center gap-4 text-center">
            <div className="rounded-2xl bg-primary/10 p-5 backdrop-blur-sm">
              <Upload className="h-10 w-10 text-primary" strokeWidth={1.5} />
            </div>
            <div>
              <p className="text-lg font-semibold text-foreground">Drop your CSV file here</p>
              <p className="mt-1.5 text-sm text-muted-foreground">or click to browse</p>
            </div>
            {file && (
              <div className="flex items-center gap-3 rounded-xl border border-border bg-white px-4 py-2.5 shadow-sm">
                <FileText className="h-4 w-4 text-primary" />
                <span className="text-sm font-medium text-foreground">{file.name}</span>
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    clearFile()
                  }}
                  className="ml-2 rounded-full p-1 hover:bg-secondary transition-colors"
                >
                  <X className="h-3.5 w-3.5 text-muted-foreground" />
                </button>
              </div>
            )}
          </div>
        </div>
      </Card>

      {error && (
        <Alert variant="destructive" className="border-destructive/20 bg-destructive/5 backdrop-blur-sm">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription className="text-sm">{error}</AlertDescription>
        </Alert>
      )}

      {result && (
        <div className="grid gap-4 md:grid-cols-3">
          <Card className="border border-border bg-white/80 p-5 shadow-sm backdrop-blur-sm">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-green-500/10 p-2.5">
                <CheckCircle2 className="h-5 w-5 text-green-600" strokeWidth={2} />
              </div>
              <div>
                <p className="text-xs font-medium text-muted-foreground">Status</p>
                <p className="text-lg font-semibold text-foreground">Converted</p>
              </div>
            </div>
          </Card>
          <Card className="border border-border bg-white/80 p-5 shadow-sm backdrop-blur-sm">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-primary/10 p-2.5">
                <FileText className="h-5 w-5 text-primary" strokeWidth={2} />
              </div>
              <div>
                <p className="text-xs font-medium text-muted-foreground">Rows</p>
                <p className="text-lg font-semibold text-foreground">{result.rowCount}</p>
              </div>
            </div>
          </Card>
          <Card className="border border-border bg-white/80 p-5 shadow-sm backdrop-blur-sm">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-primary/10 p-2.5">
                <FileText className="h-5 w-5 text-primary" strokeWidth={2} />
              </div>
              <div>
                <p className="text-xs font-medium text-muted-foreground">Columns</p>
                <p className="text-lg font-semibold text-foreground">{result.columnCount}</p>
              </div>
            </div>
          </Card>
        </div>
      )}

      {result && (
        <Card className="overflow-hidden border border-border bg-white/80 shadow-lg backdrop-blur-sm">
          <Tabs defaultValue="json" className="w-full">
            <div className="border-b border-border bg-gradient-to-b from-white to-gray-50/50 px-6 pt-5">
              <TabsList className="bg-secondary/50 backdrop-blur-sm">
                <TabsTrigger value="json" className="data-[state=active]:bg-white data-[state=active]:shadow-sm">
                  JSON Output
                </TabsTrigger>
                <TabsTrigger value="csv" className="data-[state=active]:bg-white data-[state=active]:shadow-sm">
                  CSV Input
                </TabsTrigger>
              </TabsList>
            </div>
            <TabsContent value="json" className="p-6">
              <div className="relative">
                <pre className="max-h-96 overflow-auto rounded-xl border border-border bg-secondary/30 p-5 text-sm backdrop-blur-sm">
                  <code className="font-mono text-foreground">{result.json}</code>
                </pre>
                <Button
                  onClick={downloadJSON}
                  className="absolute right-6 top-6 rounded-lg bg-primary font-medium text-primary-foreground shadow-sm hover:bg-primary/90"
                  size="sm"
                >
                  <Download className="mr-2 h-4 w-4" />
                  Download JSON
                </Button>
              </div>
            </TabsContent>
            <TabsContent value="csv" className="p-6">
              <pre className="max-h-96 overflow-auto rounded-xl border border-border bg-secondary/30 p-5 text-sm backdrop-blur-sm">
                <code className="font-mono text-foreground">{csvContent}</code>
              </pre>
            </TabsContent>
          </Tabs>
        </Card>
      )}

      {isProcessing && (
        <div className="flex items-center justify-center py-8">
          <div className="flex items-center gap-3 rounded-xl border border-border bg-white/80 px-5 py-3 shadow-sm backdrop-blur-sm">
            <div className="h-4 w-4 animate-spin rounded-full border-2 border-primary border-t-transparent" />
            <p className="text-sm font-medium text-muted-foreground">Processing your file...</p>
          </div>
        </div>
      )}
    </div>
  )
}
