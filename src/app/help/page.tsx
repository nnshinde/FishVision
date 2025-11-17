
'use client';

import { useState, useMemo } from 'react';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
  Fish,
  Users,
  Ruler,
  HelpCircle,
  Lightbulb,
  Camera,
  Search,
  BookOpen,
  Mail,
  ShieldQuestion,
  CheckCircle,
  XCircle,
} from 'lucide-react';

const faqData = [
  {
    question: 'What types of fish can I identify?',
    answer:
      "Our AI is trained on a vast dataset of both freshwater and saltwater fish. It can identify a wide range of common aquarium fish, as well as many species found in the wild. The identification works whether the fish is in an aquarium, at a market, or in its natural habitat.",
  },
  {
    question: 'How accurate is the AI identification?',
    answer:
      'Our AI is highly accurate, but it is not infallible. It provides a confidence score with each identification to help you gauge the likelihood of a correct match. For critical applications, such as treatment for rare diseases, we always recommend consulting with a professional aquarist or veterinarian. Accuracy is best with clear, well-lit photos.',
  },
  {
    question: 'Can I save my results?',
    answer:
      'Yes! After a scan, you can use the "Save Result" button on the results page. This will add the scan, including the photo, identification, and any health analysis, to your local Scan History. You can view your last 10 saved scans on the History page.',
  },
  {
    question: 'Is my data private?',
    answer:
      'Your privacy is important. By default, images are uploaded to our secure server for AI analysis and are not stored long-term. For full privacy, you can enable "Local-only Mode" in the Settings page. This will prevent any image uploads, though it will also disable the AI analysis features.',
  },
  {
    question: 'How do I check if two fish are compatible?',
    answer:
      'Navigate to the "Compatibility" tab on the home page. Add two or more fish species to the list using the search bar, then click "Check Compatibility." The AI will analyze each pair and tell you if they are Compatible, require Caution, or are Incompatible, along with a reason.',
  },
  {
    question: 'What tank size do I need?',
    answer:
      'Use the "Calculator" tab on the home page. Enter your tank\'s dimensions (length, width, and height) and add the fish you own or plan to own. The calculator will estimate your tank\'s volume and its current stocking level, providing recommendations to ensure your fish have enough space.',
  },
    {
    question: 'Can I use this for saltwater fish?',
    answer:
      'Yes, the AI model includes a wide variety of saltwater and marine fish in its training data, so it is capable of identifying them. The care profiles and compatibility checks also cover many common saltwater species.',
  },
  {
    question: 'How do I contact support?',
    answer:
      'For support, questions, or feedback, please email us at support@fishkeepersclub.com. We appreciate your input and are here to help!',
  },
];

export default function HelpPage() {
  const [searchTerm, setSearchTerm] = useState('');

  const filteredFaqs = useMemo(() => {
    if (!searchTerm) return faqData;
    const lowercasedTerm = searchTerm.toLowerCase();
    return faqData.filter(
      item =>
        item.question.toLowerCase().includes(lowercasedTerm) ||
        item.answer.toLowerCase().includes(lowercasedTerm)
    );
  }, [searchTerm]);

  return (
    <div className="container mx-auto max-w-4xl py-8 px-4">
      <header className="mb-8 text-center">
        <BookOpen className="mx-auto h-12 w-12 text-primary" />
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight mt-4">Help & Documentation</h1>
        <p className="text-lg text-muted-foreground mt-2">
          Find answers to your questions and learn how to get the most out of the AI Aquarist Toolkit.
        </p>
      </header>

      <div className="space-y-12">
        {/* How It Works Section */}
        <section id="how-it-works">
          <h2 className="text-2xl font-bold flex items-center gap-3 mb-4">
            <HelpCircle className="h-7 w-7 text-primary" />
            How It Works
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2"><Fish className="h-5 w-5" /> Fish Identification</CardTitle>
              </CardHeader>
              <CardContent className="text-sm text-muted-foreground space-y-2">
                <p>1. Go to the "Scan" tab.</p>
                <p>2. Upload an image or use your camera.</p>
                <p>3. Click "Analyze & Identify".</p>
                <p>4. View species, facts, and health status.</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2"><Users className="h-5 w-5" /> Compatibility</CardTitle>
              </CardHeader>
              <CardContent className="text-sm text-muted-foreground space-y-2">
                <p>1. Go to the "Compatibility" tab.</p>
                <p>2. Add at least two fish species.</p>
                <p>3. Click "Check Compatibility".</p>
                <p>4. Review compatibility results.</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2"><Ruler className="h-5 w-5" /> Tank Calculator</CardTitle>
              </CardHeader>
              <CardContent className="text-sm text-muted-foreground space-y-2">
                <p>1. Go to the "Calculator" tab.</p>
                <p>2. Enter your tank dimensions.</p>
                <p>3. Add your fish and their quantities.</p>
                <p>4. Click "Calculate" for stocking levels.</p>
              </CardContent>
            </Card>
          </div>
        </section>

        {/* FAQ Section */}
        <section id="faq">
          <h2 className="text-2xl font-bold flex items-center gap-3 mb-4">
            <ShieldQuestion className="h-7 w-7 text-primary" />
            Frequently Asked Questions
          </h2>
          <div className="relative mb-4">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              type="text"
              placeholder="Search questions..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
          <Card>
            <Accordion type="single" collapsible className="w-full">
              {filteredFaqs.length > 0 ? (
                filteredFaqs.map((faq, index) => (
                  <AccordionItem value={`item-${index}`} key={index}>
                    <AccordionTrigger className="p-4 text-left font-semibold hover:no-underline">
                      {faq.question}
                    </AccordionTrigger>
                    <AccordionContent className="p-4 pt-0 text-muted-foreground">
                      {faq.answer}
                    </AccordionContent>
                  </AccordionItem>
                ))
              ) : (
                <p className="p-4 text-center text-muted-foreground">No questions match your search.</p>
              )}
            </Accordion>
          </Card>
        </section>

        {/* Quick Tips Section */}
        <section id="tips">
          <h2 className="text-2xl font-bold flex items-center gap-3 mb-4">
            <Lightbulb className="h-7 w-7 text-primary" />
            Quick Tips for Best Results
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg"><Camera className="h-5 w-5" /> Taking Good Photos</CardTitle>
              </CardHeader>
              <CardContent className="text-sm space-y-2">
                <p className='flex items-start gap-2'><CheckCircle className="h-4 w-4 text-green-500 mt-0.5 shrink-0" /> <strong>Use good lighting:</strong> Avoid harsh shadows and reflections.</p>
                <p className='flex items-start gap-2'><CheckCircle className="h-4 w-4 text-green-500 mt-0.5 shrink-0" /> <strong>Focus on the fish:</strong> Ensure the fish is sharp and not blurry.</p>
                <p className='flex items-start gap-2'><CheckCircle className="h-4 w-4 text-green-500 mt-0.5 shrink-0" /> <strong>Show the full body:</strong> Capture the entire fish, including its fins, if possible.</p>
                <p className='flex items-start gap-2'><XCircle className="h-4 w-4 text-red-500 mt-0.5 shrink-0" /> <strong>Avoid obstructions:</strong> Don't have plants or decorations blocking the view.</p>
              </CardContent>
            </Card>
             <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg"><Ruler className="h-5 w-5" /> Aquarium Maintenance</CardTitle>
              </CardHeader>
              <CardContent className="text-sm space-y-2 text-muted-foreground">
                <p><strong>Weekly:</strong> Perform a 25% water change. Test water parameters (pH, ammonia, nitrite, nitrate).</p>
                <p><strong>Monthly:</strong> Clean the filter media (rinse in old tank water). Prune live plants.</p>
                <p><strong>General:</strong> Feed your fish appropriate amounts once or twice daily. Observe them for any signs of stress or disease.</p>
              </CardContent>
            </Card>
          </div>
        </section>
      </div>
    </div>
  );
}
