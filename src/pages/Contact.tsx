import { useState } from 'react';
import { Mail, Phone, MapPin, Send, CheckCircle, Users, Handshake, BookOpen, Mic, LifeBuoy, MessageCircle } from 'lucide-react';
import { Layout } from '@/components/layout/Layout';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

// [label, icon, organisation label, prompt for the message]
const reasons = [
  ['Start a club', Users, 'School name', 'Which town is your school in, who would lead the club, and is a matron or patron supporting it?'],
  ['Partner with us', Handshake, 'Organisation', 'What does your organisation do, and how would you like to work together?'],
  ['Request materials', BookOpen, 'School or club', 'What do you need, and for how many students?'],
  ['Invite a speaker', Mic, 'School or organisation', 'When and where is the event, and who will attend?'],
  ['Lessons or account help', LifeBuoy, 'School (optional)', 'What were you trying to do, and what happened? Never send your password.'],
  ['Something else', MessageCircle, 'School or organisation (optional)', 'How can we help?'],
] as const;

const Contact = () => {
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [reason, setReason] = useState(0);
  const [topic, , orgLabel, prompt] = reasons[reason];
  const orgRequired = !orgLabel.includes('optional');
  const [formData, setFormData] = useState({
    school_name: '',
    contact_name: '',
    email: '',
    phone: '',
    message: '',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    
    const { error } = await supabase.functions.invoke('contact-submit', {
      body: { ...formData, school_name: formData.school_name || 'Individual', message: `[${topic}] ${formData.message}` },
    });

    if (error) {
      toast({
        title: "Error sending message",
        description: "Please try again later.",
        variant: "destructive",
      });
    } else {
      setIsSubmitted(true);
      toast({
        title: "Message sent successfully!",
        description: "We'll get back to you within 2-3 business days.",
      });
    }
    setIsSubmitting(false);
  };

  const handleChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  return (
    <Layout>
      <section className="pt-24 pb-12 gradient-hero">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl mx-auto text-center opacity-0 animate-fade-up">
            <h1 className="text-4xl md:text-5xl font-bold text-foreground mb-4">How can we help?</h1>
            <p className="text-lg text-muted-foreground">
              Pick what you’re writing about and we’ll ask the right questions.
            </p>
          </div>
        </div>
      </section>

      <section className="py-16 bg-background">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div role="group" aria-label="Reason for writing" className="mx-auto mb-12 grid max-w-4xl grid-cols-2 gap-3 md:grid-cols-3">
            {reasons.map(([label, Icon], i) => (
              <button key={label} type="button" aria-pressed={reason === i} onClick={() => { setReason(i); setIsSubmitted(false); }}
                className={`rounded-3xl border p-5 text-left transition-colors ${reason === i ? 'border-primary bg-primary/5' : 'border-border bg-card hover:border-primary/40'}`}>
                <Icon className="mb-4 h-6 w-6 text-primary" strokeWidth={1.75} />
                <span className="font-semibold text-foreground">{label}</span>
              </button>
            ))}
          </div>
          <div className="grid lg:grid-cols-3 gap-12">
            <div className="lg:col-span-1 opacity-0 animate-fade-up">
              <h2 className="text-2xl font-bold text-foreground mb-6">Get in Touch</h2>
              <div className="space-y-6">
                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center flex-shrink-0">
                    <Mail className="w-5 h-5 text-primary" />
                  </div>
                  <div>
                    <h3 className="font-medium text-foreground">Email</h3>
                    <a href="mailto:info@finlit-zm.org" className="text-muted-foreground hover:text-primary transition-colors">info@finlit-zm.org</a>
                  </div>
                </div>
                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center flex-shrink-0">
                    <Phone className="w-5 h-5 text-primary" />
                  </div>
                  <div>
                    <h3 className="font-medium text-foreground">Phone</h3>
                    <p className="text-muted-foreground">+260 965098112</p>
                  </div>
                </div>
                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center flex-shrink-0">
                    <MapPin className="w-5 h-5 text-primary" />
                  </div>
                  <div>
                    <h3 className="font-medium text-foreground">Location</h3>
                    <p className="text-muted-foreground">Lusaka, Zambia</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-2 opacity-0 animate-fade-up stagger-1">
              <div className="bg-card rounded-2xl p-8 shadow-soft">
                {isSubmitted ? (
                  <div className="text-center py-12">
                    <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
                      <CheckCircle className="w-8 h-8 text-primary" />
                    </div>
                    <h3 className="text-2xl font-bold text-foreground mb-2">Thank You!</h3>
                    <p className="text-muted-foreground mb-6">Your message has been received. We'll get back to you within 2-3 business days.</p>
                    <Button onClick={() => setIsSubmitted(false)}>Send Another Message</Button>
                  </div>
                ) : (
                  <form onSubmit={handleSubmit} className="space-y-6">
                    <div className="grid md:grid-cols-2 gap-6">
                      <div className="space-y-2">
                        <Label htmlFor="school_name">{orgLabel}{orgRequired && ' *'}</Label>
                        <Input id="school_name" required={orgRequired} value={formData.school_name} onChange={(e) => handleChange('school_name', e.target.value)} />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="contact_name">Your name *</Label>
                        <Input id="contact_name" required value={formData.contact_name} onChange={(e) => handleChange('contact_name', e.target.value)} placeholder="Your full name" />
                      </div>
                    </div>
                    <div className="grid md:grid-cols-2 gap-6">
                      <div className="space-y-2">
                        <Label htmlFor="email">Email Address *</Label>
                        <Input id="email" type="email" required value={formData.email} onChange={(e) => handleChange('email', e.target.value)} placeholder="your.email@school.edu" />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="phone">Phone Number</Label>
                        <Input id="phone" type="tel" value={formData.phone} onChange={(e) => handleChange('phone', e.target.value)} placeholder="+260 97 123 4567" />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="message">{prompt} *</Label>
                      <Textarea id="message" required rows={5} value={formData.message} onChange={(e) => handleChange('message', e.target.value)} />
                    </div>
                    <Button type="submit" variant="hero" size="lg" className="w-full" disabled={isSubmitting}>
                      {isSubmitting ? 'Sending...' : <><Send className="mr-2" size={18} />Send Message</>}
                    </Button>
                  </form>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>
    </Layout>
  );
};

export default Contact;
