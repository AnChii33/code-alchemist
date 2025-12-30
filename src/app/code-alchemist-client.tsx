"use client";

import { useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import { Code, Lightbulb, Loader2, Sun, Moon } from "lucide-react";
import { useTheme } from "next-themes";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { useToast } from "@/hooks/use-toast";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";


import { explainCode, type ExplainCodeOutput } from "@/ai/flows/explain-code";
import { suggestProblemApproaches, type SuggestProblemApproachesOutput } from "@/ai/flows/suggest-problem-approaches";

type Mode = "explain" | "approach";

type AIResponse = ExplainCodeOutput | SuggestProblemApproachesOutput | null;

const languages = [
  { value: "javascript", label: "JavaScript", placeholder: `function helloWorld() {\n  console.log("Hello, World!");\n}` },
  { value: "python", label: "Python", placeholder: `def hello_world():\n  print("Hello, World!")` },
  { value: "java", label: "Java", placeholder: `public class HelloWorld {\n  public static void main(String[] args) {\n    System.out.println("Hello, World!");\n  }\n}` },
  { value: "c", label: "C", placeholder: `#include <stdio.h>\n\nint main() {\n  printf("Hello, World!\\n");\n  return 0;\n}` },
  { value: "cpp", label: "C++", placeholder: `#include <iostream>\n\nint main() {\n  std::cout << "Hello, World!" << std::endl;\n  return 0;\n}` },
  { value: "csharp", label: "C#", placeholder: `using System;\n\nclass Program {\n  static void Main() {\n    Console.WriteLine("Hello, World!");\n  }\n}` },
  { value: "typescript", label: "TypeScript", placeholder: `function helloWorld(): void {\n  console.log("Hello, World!");\n}` },
  { value: "go", label: "Go", placeholder: `package main\n\nimport "fmt"\n\nfunc main() {\n  fmt.Println("Hello, World!")\n}` },
  { value: "rust", label: "Rust", placeholder: `fn main() {\n  println!("Hello, World!");\n}` },
  { value: "swift", label: "Swift", placeholder: `import Swift\n\nprint("Hello, World!")` },
  { value: "kotlin", label: "Kotlin", placeholder: `fun main() {\n  println("Hello, World!")\n}` },
  { value: "php", label: "PHP", placeholder: `<?php\n\necho "Hello, World!";` },
  { value: "other", label: "Other", placeholder: `// Your code snippet here` },
];

function ThemeToggle() {
    const { setTheme, theme } = useTheme();

    return (
        <TooltipProvider>
            <Tooltip>
                <TooltipTrigger asChild>
                    <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setTheme(theme === "light" ? "dark" : "light")}
                        className="absolute top-4 right-4"
                    >
                        <Sun className="h-[1.2rem] w-[1.2rem] rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
                        <Moon className="absolute h-[1.2rem] w-[1.2rem] rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
                        <span className="sr-only">Toggle theme</span>
                    </Button>
                </TooltipTrigger>
                <TooltipContent>
                    <p>Toggle theme</p>
                </TooltipContent>
            </Tooltip>
        </TooltipProvider>
    );
}


export function CodeAlchemistClient() {
  const [mode, setMode] = useState<Mode>("explain");
  const [language, setLanguage] = useState<string>(languages[0].value);
  const [inputValue, setInputValue] = useState<string>("");
  const [response, setResponse] = useState<AIResponse>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const { toast } = useToast();

  const handleModeChange = (newMode: Mode) => {
    setMode(newMode);
    setInputValue("");
    setResponse(null);
  };

  const handleInputChange = (e: ChangeEvent<HTMLTextAreaElement>) => {
    setInputValue(e.target.value);
  };

  const handleLanguageChange = (newLanguage: string) => {
    setLanguage(newLanguage);
    const selectedLanguage = languages.find(l => l.value === newLanguage);
    const newPlaceholder = selectedLanguage?.placeholder || "";
    // If user hasn't typed anything, or the current value is a placeholder, do nothing.
    // The placeholder in the textarea will update automatically.
    // If they have typed, we leave their text.
    if (inputValue.trim() === "" || languages.some(l => l.placeholder === inputValue)) {
      setInputValue("");
    }
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!inputValue.trim()) {
      toast({
        title: "Input Error",
        description: "Input cannot be empty.",
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);
    setResponse(null);

    try {
      if (mode === "explain") {
        const res = await explainCode({ code: inputValue, language });
        setResponse(res);
      } else {
        const res = await suggestProblemApproaches({ problemDescription: inputValue });
        if (res.approaches.length === 0) {
            toast({
                title: "No suggestions found",
                description: "The AI could not find any specific approaches. Try rephrasing your problem.",
            });
        }
        setResponse(res);
      }
    } catch (err) {
      console.error(err);
      toast({
        title: "An Error Occurred",
        description: "An unexpected error occurred. Please try again later.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const formatText = (text: string) => {
    // Process text for bold, italics, and inline code
    const processLine = (line: string) =>
        line
        .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
        .replace(/\*(.*?)\*/g, '<em>$1</em>')
        .replace(/`(.*?)`/g, '<code class="font-code bg-muted px-1.5 py-0.5 rounded-md">$1</code>');

    const blocks = text.split(/(\n\n+|\n```[\s\S]*?```\n)/g);
    const elements: JSX.Element[] = [];

    let inList: 'ol' | 'ul' | null = null;
    let listItems: string[] = [];

    const flushList = () => {
        if (listItems.length > 0 && inList) {
            const ListComponent = inList;
            elements.push(
                <ListComponent key={`list-${elements.length}`} className={`${inList === 'ol' ? 'list-decimal' : 'list-disc'} pl-6 space-y-2 my-4`}>
                    {listItems.map((item, index) => (
                        <li key={index} dangerouslySetInnerHTML={{ __html: item }} />
                    ))}
                </ListComponent>
            );
        }
        listItems = [];
        inList = null;
    };


    blocks.forEach((block, index) => {
        if (!block?.trim()) return;

        // Code blocks
        if (block.startsWith("\n```") && block.endsWith("```\n")) {
            flushList();
            const language = (block.match(/```(\w+)\n/)?.[1] || '').trim();
            const code = block.replace(/```\w*\n/, '').replace(/\n```/, '');
            elements.push(
                <pre key={`code-block-${index}`} className="bg-muted p-4 rounded-md my-4 overflow-x-auto">
                    <code className={`font-code text-sm ${language ? `language-${language}` : ''}`}>{code}</code>
                </pre>
            );
            return;
        }
        
        const lines = block.trim().split('\n');

        lines.forEach(line => {
            const olMatch = line.match(/^\s*\d+\.\s+(.*)/);
            const ulMatch = line.match(/^\s*[-\*]\s+(.*)/);

            if (olMatch) {
                if (inList !== 'ol') {
                    flushList();
                    inList = 'ol';
                }
                listItems.push(processLine(olMatch[1]));
            } else if (ulMatch) {
                if (inList !== 'ul') {
                    flushList();
                    inList = 'ul';
                }
                listItems.push(processLine(ulMatch[1]));
            } else {
                flushList();
                if (line.trim()) {
                    elements.push(
                      <p key={`p-${index}-${elements.length}`} dangerouslySetInnerHTML={{ __html: processLine(line) }} className="my-2"></p>
                    );
                }
            }
        });
    });

    flushList(); // Make sure to flush any remaining list items
    return elements;
  };


  const renderResponse = () => {
    if (!response) return null;

    if (mode === "explain" && "explanation" in response) {
      return (
        <Card className="mt-6 bg-background/50 shadow-inner">
          <CardHeader>
            <CardTitle className="font-headline text-xl flex items-center gap-2">
              <Code className="w-5 h-5" /> Code Explanation
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4 text-base font-body text-foreground/90 prose prose-sm dark:prose-invert max-w-none">
              {formatText(response.explanation)}
            </div>
          </CardContent>
        </Card>
      );
    }

    if (mode === "approach" && "approaches" in response && response.approaches.length > 0) {
      // Don't render if the only approach is "Out of Scope"
      if (response.approaches.length === 1 && response.approaches[0].approachName === "Out of Scope") {
         return (
            <Card className="mt-6 bg-background/50 shadow-inner">
              <CardHeader>
                <CardTitle className="font-headline text-xl flex items-center gap-2">
                  <Lightbulb className="w-5 h-5" /> Out of Scope
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4 text-base font-body text-foreground/90 prose prose-sm dark:prose-invert max-w-none">
                  {formatText(response.approaches[0].explanation)}
                </div>
              </CardContent>
            </Card>
          );
      }
        
      return (
        <Card className="mt-6 bg-background/50 shadow-inner">
          <CardHeader>
            <CardTitle className="font-headline text-xl flex items-center gap-2">
              <Lightbulb className="w-5 h-5" /> Suggested Approaches
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Accordion type="single" collapsible className="w-full">
              {response.approaches.map((approach, index) => (
                <AccordionItem value={`item-${index}`} key={index}>
                  <AccordionTrigger className="font-headline text-lg text-left hover:no-underline">{approach.approachName}</AccordionTrigger>
                  <AccordionContent className="text-base font-body text-foreground/90 prose prose-sm dark:prose-invert max-w-none">
                     <div className="space-y-4">{formatText(approach.explanation)}</div>
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </CardContent>
        </Card>
      );
    }

    return null;
  };

  const placeholderText = mode === 'explain' 
    ? languages.find(l => l.value === language)?.placeholder
    : "e.g., How to sort an array of objects by a specific property in JavaScript?";


  return (
    <div className="min-h-screen w-full bg-background flex items-center justify-center p-4 selection:bg-primary/20">
      <Card className="w-full max-w-3xl shadow-2xl shadow-primary/10 border-primary/20 relative">
        <ThemeToggle />
        <CardHeader className="text-center">
          <div className="flex justify-center items-center gap-4">
             <svg width="48" height="48" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" className="text-primary">
                <path d="M18 40.9999H30" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"/>
                <path d="M24 33.9999V40.9999" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"/>
                <path d="M18.8572 19.5428L16 11.7142L24 4L32 11.7142L29.1429 19.5428" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"/>
                <path d="M24 34C29.5228 34 34 29.5228 34 24C34 18.4772 29.5228 14 24 14C18.4772 14 14 18.4772 14 24C14 29.5228 18.4772 34 24 34Z" stroke="currentColor" strokeWidth="4" strokeLinejoin="round"/>
            </svg>
            <CardTitle className="font-headline text-5xl tracking-tighter">Code Alchemist</CardTitle>
          </div>
          <CardDescription className="font-body text-lg text-foreground/70 pt-2">Your AI-powered expert for code and problem-solving</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="transition-all duration-300">
            <div className="space-y-6">
              <div>
                <Label className="font-headline text-base mb-3 block">Choose your goal:</Label>
                <RadioGroup
                  value={mode}
                  onValueChange={(value: Mode) => handleModeChange(value)}
                  className="flex items-center gap-6"
                >
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="explain" id="r1" />
                    <Label htmlFor="r1" className="font-body text-base flex items-center gap-2 cursor-pointer"><Code className="w-4 h-4 text-primary"/>Explain Code</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="approach" id="r2" />
                    <Label htmlFor="r2" className="font-body text-base flex items-center gap-2 cursor-pointer"><Lightbulb className="w-4 h-4 text-primary"/>Suggest Approaches</Label>
                  </div>
                </RadioGroup>
              </div>
              
              {mode === 'explain' && (
                <div className="animate-in fade-in duration-300">
                    <Label htmlFor="language-select" className="font-headline text-base mb-2 block">
                        Language
                    </Label>
                    <Select value={language} onValueChange={handleLanguageChange}>
                        <SelectTrigger id="language-select" className="w-[180px]">
                            <SelectValue placeholder="Select language" />
                        </SelectTrigger>
                        <SelectContent>
                            {languages.map(lang => (
                                <SelectItem key={lang.value} value={lang.value}>{lang.label}</SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>
              )}

              <div className="relative">
                <Label htmlFor="input-area" className="font-headline text-base mb-2 block">
                  {mode === 'explain' ? 'Enter code snippet below' : 'Describe your programming problem'}
                </Label>
                <Textarea
                  id="input-area"
                  placeholder={placeholderText}
                  value={inputValue}
                  onChange={handleInputChange}
                  className="min-h-[200px] font-code text-sm"
                  rows={10}
                />
              </div>
              
              <Button type="submit" disabled={isLoading} size="lg" className="w-full font-headline text-lg">
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                    Analyzing...
                  </>
                ) : (
                  'Conjure Solution'
                )}
              </Button>
            </div>
          </form>
          
          <div className="mt-4 animate-in fade-in duration-500">
            {renderResponse()}
          </div>

        </CardContent>
      </Card>
    </div>
  );
}
