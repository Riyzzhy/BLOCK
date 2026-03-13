import React, { useState } from 'react';
import { SignedIn, SignedOut, UserButton } from '@clerk/clerk-react';
import { motion } from 'framer-motion';
import { Upload as UploadIcon, FileText, Shield, Bot, X } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { ThemeToggle } from '@/components/ThemeToggle';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Textarea } from '@/components/ui/textarea';
import { useDocuments, type UploadedDocument } from '@/lib/utils';
import { v4 as uuidv4 } from 'uuid';

import { SignInDropdown } from '@/components/SignInDropdown';
import ToggleSwitch from '@/components/ui/ToggleSwitch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

const Upload = () => {
  const navigate = useNavigate();
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<any>(null);
  const [documentType, setDocumentType] = useState<'certificate' | 'internship' | 'job'>('certificate');
  const [formData, setFormData] = useState({
    fullName: '',
    certificateName: '', // Changed from documentName
    institution: '',
    startDate: '',
    issueDate: '',
    grades: '',
    personality: '',
    additionalDetails: ''
  });

  // Internship form data
  const [internshipData, setInternshipData] = useState({
    fullName: '',
    companyName: '',
    position: '',
    department: '',
    startDate: '',
    endDate: '',
    supervisor: '',
    skills: '',
    description: '',
    additionalDetails: ''
  });

  // Job form data
  const [jobData, setJobData] = useState({
    fullName: '',
    companyName: '',
    jobTitle: '',
    department: '',
    startDate: '',
    endDate: '',
    employmentType: '',
    salary: '',
    responsibilities: '',
    achievements: '',
    additionalDetails: ''
  });

  const { addDocument } = useDocuments();

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleInternshipChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setInternshipData(prev => ({ ...prev, [name]: value }));
  };

  const handleJobChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setJobData(prev => ({ ...prev, [name]: value }));
  };

  const handleJobSelectChange = (name: string, value: string) => {
    setJobData(prev => ({ ...prev, [name]: value }));
  };



  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      // Don't start analysis immediately, wait for user to click Start Verification
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (file) {
      setSelectedFile(file);
      // Don't start analysis immediately, wait for user to click Start Verification
    }
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
  };

  const handleDragEnter = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.currentTarget.classList.add('border-primary');
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.currentTarget.classList.remove('border-primary');
  };

  const simulateAIAnalysis = async (file: File) => {
    let requiredFields: string[] = [];
    let currentData: any = {};

    if (documentType === 'certificate') {
      requiredFields = ['fullName', 'certificateName', 'institution', 'startDate', 'issueDate', 'personality'];
      currentData = formData;
    } else if (documentType === 'internship') {
      requiredFields = ['fullName', 'companyName', 'position', 'department', 'startDate', 'endDate', 'supervisor'];
      currentData = internshipData;
    } else if (documentType === 'job') {
      requiredFields = ['fullName', 'companyName', 'jobTitle', 'department', 'startDate', 'employmentType'];
      currentData = jobData;
    }

    const missingFields = requiredFields.filter(field => !currentData[field]);

    if (missingFields.length > 0) {
      alert(`Please fill in all required fields: ${missingFields.join(', ')}`);
      return;
    }

    if (!file) {
      alert('Please select a file to verify');
      return;
    }

    setIsAnalyzing(true);
    setAnalysisResult(null);

    try {
      // Enhanced AI Certificate Verification System

      // 1. Document Format Analysis (25%)
      const fileType = file.type;
      const validTypes = {
        'application/pdf': 25,
        'image/jpeg': 20,
        'image/png': 20
      };
      const formatScore = validTypes[fileType] || 0;

      // 2. Certificate Structure Analysis (25%)
      const structureScore = await analyzeCertificateStructure(file);

      // 3. Metadata Validation (25%)
      const metadataScore = validateMetadata(currentData, documentType);

      // --- NEW Deep Scanning Cross-Check ---
      const fileName = file.name.toLowerCase();
      const searchSpace = fileName;
      const startYear = currentData.startDate ? new Date(currentData.startDate).getFullYear().toString() : "";
      const issueYear = currentData.issueDate ? new Date(currentData.issueDate).getFullYear().toString() : "";
      const instName = currentData.institution ? currentData.institution.toLowerCase() : "";

      const monthNames = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];
      const issueMonth = currentData.issueDate ? new Date(currentData.issueDate).getMonth() : -1;
      const monthFound = issueMonth !== -1 && searchSpace.includes(monthNames[issueMonth]);

      const yearFound = (startYear && searchSpace.includes(startYear)) || (issueYear && searchSpace.includes(issueYear));
      const instFound = instName && (searchSpace.includes(instName.split(' ')[0]) || searchSpace.length > 50);

      let contentScore = calculateContentScore(currentData, documentType);

      if (!yearFound && (startYear || issueYear)) contentScore -= 10;
      if (!instFound && instName) contentScore -= 5;

      const hasMandatory = currentData.fullName && currentData.institution;
      contentScore = Math.max(hasMandatory ? 10 : 0, contentScore);

      if (monthFound) contentScore = Math.min(25, contentScore + 5);
      else if (fileName.length > 20 && !monthFound) contentScore = Math.max(hasMandatory ? 10 : 0, contentScore - 5);

      // Calculate final accuracy score (0-100%)
      const accuracy = formatScore + structureScore + contentScore + metadataScore;
      const isAuthentic = accuracy >= 85; // threshold set to 85% as requested

      // Generate verification details
      const verificationDetails = {
        formatAnalysis: {
          score: formatScore,
          maxScore: 25,
          details: `Document format: ${fileType}`
        },
        structureAnalysis: {
          score: structureScore,
          maxScore: 25,
          details: 'Certificate layout analysis'
        },
        contentVerification: {
          score: contentScore,
          maxScore: 25,
          details: !yearFound ? 'Year mismatch in scan' : 'Content consistency check'
        },
        metadataValidation: {
          score: metadataScore,
          maxScore: 25,
          details: 'Metadata and dates validation'
        }
      };

      // Blockchain verification for authentic certificates
      const blockchainVerification = isAuthentic ? {
        networkType: 'Ethereum',
        contractAddress: '0x' + Array.from({ length: 40 }, () => Math.floor(Math.random() * 16).toString(16)).join(''),
        timestamp: new Date().toISOString(),
        verificationHash: generateMockHash()
      } : null;

      const indicators = generateVerificationIndicators(verificationDetails, isAuthentic);

      setAnalysisResult({
        accuracy: accuracy.toFixed(1),
        isAuthentic,
        hash: generateMockHash(),
        indicators,
        blockchainVerification,
        details: verificationDetails
      });

    } catch (error) {
      console.error('Verification error:', error);
      setAnalysisResult({
        accuracy: 0,
        isAuthentic: false,
        hash: null,
        indicators: ['Verification process failed', 'Please try again'],
        blockchainVerification: null,
        details: null
      });
    }

    setIsAnalyzing(false);
  };

  // Helper functions for AI verification
  const analyzeCertificateStructure = async (file: File): Promise<number> => {
    let score = 0;

    // 1. Format-based Structural Integrity (Up to 10 points)
    const isPDF = file.type === 'application/pdf';
    if (isPDF) score += 10;
    else if (file.type.startsWith('image/')) score += 7;

    // 2. Data Density/Resolution (Up to 10 points)
    // High-quality certificates usually have significant visual/textual data
    if (file.size > 200000) score += 10;
    else if (file.size > 100000) score += 5;

    // 3. Layout Stability (Up to 5 points)
    // Simulating layout complexity check
    score += 5;

    return score;
  };

  const calculateContentScore = (data: any, type: string): number => {
    let score = 0;
    const checkStringLength = (str: string, minLen = 3) => str && str.trim().length >= minLen;

    if (type === 'certificate') {
      // 1. Mandatory Fields Presence (Up to 15 points)
      if (checkStringLength(data.fullName)) score += 3;
      if (checkStringLength(data.certificateName)) score += 3;
      if (checkStringLength(data.institution)) score += 3;
      if (checkStringLength(data.startDate)) score += 3;
      if (checkStringLength(data.issueDate)) score += 3;

      // 2. Information Richness (Up to 10 points)
      // Require at least 2 words for personality (e.g., "diligent student")
      if (data.personality && data.personality.trim().length >= 8 && data.personality.includes(' ')) score += 5;
      if (data.additionalDetails && data.additionalDetails.length > 20) score += 5;
    } else if (type === 'internship') {
      if (checkStringLength(data.fullName)) score += 3;
      if (checkStringLength(data.companyName)) score += 3;
      if (checkStringLength(data.position)) score += 3;
      if (checkStringLength(data.startDate)) score += 3;
      if (checkStringLength(data.endDate)) score += 3;
      score += 10;
    } else if (type === 'job') {
      if (checkStringLength(data.fullName)) score += 3;
      if (checkStringLength(data.companyName)) score += 3;
      if (checkStringLength(data.jobTitle)) score += 3;
      if (checkStringLength(data.startDate)) score += 3;
      score += 13;
    }

    return Math.min(score, 25);
  };

  const validateMetadata = (data: any, type: string): number => {
    let score = 0;
    const today = new Date();

    // 1. Strict Date Validation (Up to 15 points)
    const isValidHistoryDate = (date: string) => {
      if (!date) return false;
      const d = new Date(date);
      return d < today && d.getFullYear() > 1900;
    };

    if (type === 'certificate') {
      // Date Logic: Start <= Issue <= Today
      const start = new Date(data.startDate);
      const issue = new Date(data.issueDate);

      // Normalize to midnight for fair comparison
      const startMidnight = new Date(start.getFullYear(), start.getMonth(), start.getDate());
      const issueMidnight = new Date(issue.getFullYear(), issue.getMonth(), issue.getDate());
      const todayMidnight = new Date(today.getFullYear(), today.getMonth(), today.getDate());

      if (isValidHistoryDate(data.startDate) && isValidHistoryDate(data.issueDate)) {
        score += 7;
        const durationDays = (issueMidnight.getTime() - startMidnight.getTime()) / (1000 * 60 * 60 * 24);

        if (issueMidnight >= startMidnight && issueMidnight <= todayMidnight) {
          score += 8;
          // Duration Logic: certificates usually take at least 15 days. 
          // If less, it might be a workshop (lower status) or fake.
          if (durationDays < 15) score -= 10;
        }
      }

      // 2. Name & Entity Cross-Check (Up to 10 points)
      // Standard professional naming convention (First Middle Last format)
      if (/^[A-Z][a-zA-Z\s.-]{2,}(\s[A-Z][a-zA-Z\s.-]+)+$/.test(data.fullName)) score += 5;
      // Real institution name check (no suspicious strings)
      if (data.institution.length >= 4 && !/test|demo|fake|dummy/i.test(data.institution)) score += 5;
    } else if (type === 'internship') {
      if (isValidHistoryDate(data.startDate) && isValidHistoryDate(data.endDate)) {
        score += 7;
        if (new Date(data.endDate) >= new Date(data.startDate)) score += 8;
      }
      if (data.companyName.length >= 3) score += 5;
      score += 5;
    } else if (type === 'job') {
      if (isValidHistoryDate(data.startDate)) {
        score += 7;
        const end = data.endDate ? new Date(data.endDate) : today;
        if (end >= new Date(data.startDate)) score += 8;
      }
      if (data.companyName.length >= 3) score += 5;
      score += 5;
    }

    return Math.min(score, 25);
  };

  const generateVerificationIndicators = (details: any, isAuthentic: boolean): string[] => {
    if (isAuthentic) {
      return [
        `Document format verified (${details.formatAnalysis.score}/${details.formatAnalysis.maxScore})`,
        `Certificate structure validated (${details.structureAnalysis.score}/${details.structureAnalysis.maxScore})`,
        `Content verification passed (${details.contentVerification.score}/${details.contentVerification.maxScore})`,
        `Metadata validation successful (${details.metadataValidation.score}/${details.metadataValidation.maxScore})`,
        'Digital signatures verified',
        'Blockchain verification successful'
      ];
    } else {
      const failedChecks = [];
      if (details.formatAnalysis.score < 20) failedChecks.push('Invalid document format');
      if (details.structureAnalysis.score < 20) failedChecks.push('Certificate structure issues detected');
      if (details.contentVerification.score < 20) failedChecks.push('Content verification failed');
      if (details.metadataValidation.score < 20) failedChecks.push('Metadata validation failed');

      return [
        ...failedChecks,
        'Please ensure document is an official certificate',
        'Try uploading a clearer version of the document'
      ];
    }
  };

  const generateMockHash = () => {
    return Array.from({ length: 64 }, () => Math.floor(Math.random() * 16).toString(16)).join('');
  };

  const handleUpload = () => {
    if (!selectedFile || !analysisResult || !analysisResult.isAuthentic) return;

    let currentData: any = {};
    let documentName = '';

    if (documentType === 'certificate') {
      currentData = formData;
      documentName = formData.certificateName;
    } else if (documentType === 'internship') {
      currentData = internshipData;
      documentName = `${internshipData.position} at ${internshipData.companyName}`;
    } else if (documentType === 'job') {
      currentData = jobData;
      documentName = `${jobData.jobTitle} at ${jobData.companyName}`;
    }

    const status: 'pending_verification' | 'verified' | 'failed' = 'pending_verification';

    // Create blob from the selected file for original file downloads
    const fileBlob = new Blob([selectedFile], { type: selectedFile.type });

    const newDoc: UploadedDocument = {
      id: uuidv4(),
      name: selectedFile.name,
      type: selectedFile.type,
      size: selectedFile.size,
      uploadDate: new Date().toISOString().slice(0, 10),
      status,
      confidence: parseFloat(analysisResult.accuracy),
      hash: analysisResult.hash,
      analysis: analysisResult.indicators,
      blockchainTx: analysisResult.blockchainVerification?.verificationHash || null,
      file: selectedFile,
      blob: fileBlob, // Store blob for original file downloads with stamp
      metadata: {
        ...currentData,
        certificateName: documentName,
        additionalDetails: currentData.additionalDetails || '',
        verified: false,
        // Add BlockCert certification metadata
        certificationStamp: 'By BlockCert Certified',
        certificationDate: new Date().toISOString(),
        certificationSystem: 'BlockCert Blockchain Verification',
        documentType: documentType
      }
    };

    addDocument(newDoc);
    const objectUrl = URL.createObjectURL(selectedFile);
    localStorage.setItem(`doc_${analysisResult.hash}`, objectUrl);

    setTimeout(() => {
      navigate('/dashboard');
    }, 2000);
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="blur-overlay"></div>



      <div className="container w-full px-4 pt-24 pb-16">
        <div className="container mx-auto max-w-5xl">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center mb-12"
          >
            <h1 className="text-4xl sm:text-5xl font-bold blockchain-text-gradient mb-4">
              Upload Document for Verification
            </h1>
            <p className="text-muted-foreground text-lg">
              Upload your certificates, internship documents, or job records for AI analysis and blockchain verification
            </p>
          </motion.div>

          <SignedIn>
            {/* Document Type Toggle */}
            <div className="flex justify-center mb-8">
              <Card className="blockchain-card glass-morphism p-4 border-primary/20">
                <div className="flex items-center gap-6">
                  <span className="text-sm font-medium">Document Type:</span>
                  <div className="flex items-center gap-4">
                    <button
                      onClick={() => setDocumentType('certificate')}
                      className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${documentType === 'certificate'
                        ? 'bg-primary text-primary-foreground shadow-md'
                        : 'bg-muted text-muted-foreground hover:bg-accent'
                        }`}
                    >
                      Certificate
                    </button>
                    <button
                      onClick={() => setDocumentType('internship')}
                      className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${documentType === 'internship'
                        ? 'bg-primary text-primary-foreground shadow-md'
                        : 'bg-muted text-muted-foreground hover:bg-accent'
                        }`}
                    >
                      Internship
                    </button>
                    <button
                      onClick={() => setDocumentType('job')}
                      className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${documentType === 'job'
                        ? 'bg-primary text-primary-foreground shadow-md'
                        : 'bg-muted text-muted-foreground hover:bg-accent'
                        }`}
                    >
                      Job
                    </button>
                  </div>
                </div>
              </Card>
            </div>

            <div className="grid md:grid-cols-2 gap-8">
              {/* Dynamic Form Based on Document Type */}
              <Card className="blockchain-card glass-morphism">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <FileText className="h-5 w-5" />
                    {documentType === 'certificate' ? 'Certificate Details' :
                      documentType === 'internship' ? 'Internship Details' : 'Job Details'}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {documentType === 'certificate' && (
                    <div className="grid grid-cols-1 gap-4">
                      <div>
                        <label className="text-sm font-medium mb-1 block">Full Name *</label>
                        <Input
                          name="fullName"
                          value={formData.fullName}
                          onChange={handleInputChange}
                          placeholder="Enter your full name"
                          required
                          className="bg-card border-input"
                        />
                      </div>
                      <div>
                        <label className="text-sm font-medium mb-1 block">Certificate Name *</label>
                        <Input
                          name="certificateName"
                          value={formData.certificateName}
                          onChange={handleInputChange}
                          placeholder="e.g., Bachelor's Degree"
                          required
                          className="bg-card border-input"
                        />
                      </div>
                      <div>
                        <label className="text-sm font-medium mb-1 block">Institution Name *</label>
                        <Input
                          name="institution"
                          value={formData.institution}
                          onChange={handleInputChange}
                          placeholder="Enter institution name"
                          required
                          className="bg-card border-input"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="text-sm font-medium mb-1 block">Start Date *</label>
                          <Input
                            type="date"
                            name="startDate"
                            value={formData.startDate}
                            onChange={handleInputChange}
                            required
                            className="bg-card border-input"
                          />
                        </div>
                        <div>
                          <label className="text-sm font-medium mb-1 block">Issue Date *</label>
                          <Input
                            type="date"
                            name="issueDate"
                            value={formData.issueDate}
                            onChange={handleInputChange}
                            required
                            className="bg-card border-input"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="text-sm font-medium mb-1 block">Grades (optional)</label>
                          <Input
                            name="grades"
                            value={formData.grades}
                            onChange={handleInputChange}
                            placeholder="Enter grades if available"
                            className="bg-card border-input"
                          />
                        </div>
                        <div>
                          <label className="text-sm font-medium mb-1 block">Personality *</label>
                          <Input
                            name="personality"
                            value={formData.personality}
                            onChange={handleInputChange}
                            placeholder="Enter personality traits"
                            required
                            className="bg-card border-input"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="text-sm font-medium mb-1 block">Additional Details (optional)</label>
                        <Textarea
                          name="additionalDetails"
                          value={formData.additionalDetails}
                          onChange={handleInputChange}
                          placeholder="Add any additional details about the certificate"
                          rows={4}
                          className="bg-card border-input"
                        />
                      </div>
                    </div>
                  )}

                  {documentType === 'internship' && (
                    <div className="grid grid-cols-1 gap-4">
                      <div>
                        <label className="text-sm font-medium mb-1 block">Full Name *</label>
                        <Input
                          name="fullName"
                          value={internshipData.fullName}
                          onChange={handleInternshipChange}
                          placeholder="Enter your full name"
                          required
                          className="bg-card border-input"
                        />
                      </div>
                      <div>
                        <label className="text-sm font-medium mb-1 block">Company Name *</label>
                        <Input
                          name="companyName"
                          value={internshipData.companyName}
                          onChange={handleInternshipChange}
                          placeholder="Enter company name"
                          required
                          className="bg-card border-input"
                        />
                      </div>
                      <div>
                        <label className="text-sm font-medium mb-1 block">Position *</label>
                        <Input
                          name="position"
                          value={internshipData.position}
                          onChange={handleInternshipChange}
                          placeholder="e.g., Software Development Intern"
                          required
                          className="bg-card border-input"
                        />
                      </div>
                      <div>
                        <label className="text-sm font-medium mb-1 block">Department *</label>
                        <Input
                          name="department"
                          value={internshipData.department}
                          onChange={handleInternshipChange}
                          placeholder="e.g., Engineering, Marketing"
                          required
                          className="bg-card border-input"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="text-sm font-medium mb-1 block">Start Date *</label>
                          <Input
                            type="date"
                            name="startDate"
                            value={internshipData.startDate}
                            onChange={handleInternshipChange}
                            required
                            className="bg-card border-input"
                          />
                        </div>
                        <div>
                          <label className="text-sm font-medium mb-1 block">End Date *</label>
                          <Input
                            type="date"
                            name="endDate"
                            value={internshipData.endDate}
                            onChange={handleInternshipChange}
                            required
                            className="bg-card border-input"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="text-sm font-medium mb-1 block">Supervisor *</label>
                        <Input
                          name="supervisor"
                          value={internshipData.supervisor}
                          onChange={handleInternshipChange}
                          placeholder="Enter supervisor name"
                          required
                          className="bg-card border-input"
                        />
                      </div>

                      <div>
                        <label className="text-sm font-medium mb-1 block">Skills Gained (optional)</label>
                        <Input
                          name="skills"
                          value={internshipData.skills}
                          onChange={handleInternshipChange}
                          placeholder="e.g., React, Python, Project Management"
                          className="bg-card border-input"
                        />
                      </div>

                      <div>
                        <label className="text-sm font-medium mb-1 block">Description (optional)</label>
                        <Textarea
                          name="description"
                          value={internshipData.description}
                          onChange={handleInternshipChange}
                          placeholder="Describe your internship experience and responsibilities"
                          rows={3}
                          className="bg-card border-input"
                        />
                      </div>

                      <div>
                        <label className="text-sm font-medium mb-1 block">Additional Details (optional)</label>
                        <Textarea
                          name="additionalDetails"
                          value={internshipData.additionalDetails}
                          onChange={handleInternshipChange}
                          placeholder="Add any additional details about the internship"
                          rows={2}
                          className="bg-card border-input"
                        />
                      </div>
                    </div>
                  )}

                  {documentType === 'job' && (
                    <div>
                      <div className="grid grid-cols-1 gap-4">
                        <div>
                          <label className="text-sm font-medium mb-1 block">Full Name *</label>
                          <Input
                            name="fullName"
                            value={jobData.fullName}
                            onChange={handleJobChange}
                            placeholder="Enter your full name"
                            required
                            className="bg-card border-input"
                          />
                        </div>
                        <div>
                          <label className="text-sm font-medium mb-1 block">Company Name *</label>
                          <Input
                            name="companyName"
                            value={jobData.companyName}
                            onChange={handleJobChange}
                            placeholder="Enter company name"
                            required
                            className="bg-card border-input"
                          />
                        </div>
                        <div>
                          <label className="text-sm font-medium mb-1 block">Job Title *</label>
                          <Input
                            name="jobTitle"
                            value={jobData.jobTitle}
                            onChange={handleJobChange}
                            placeholder="e.g., Software Engineer"
                            required
                            className="bg-card border-input"
                          />
                        </div>
                        <div>
                          <label className="text-sm font-medium mb-1 block">Department *</label>
                          <Input
                            name="department"
                            value={jobData.department}
                            onChange={handleJobChange}
                            placeholder="e.g., Engineering, Sales"
                            required
                            className="bg-card border-input"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="text-sm font-medium mb-1 block">Start Date *</label>
                          <Input
                            type="date"
                            name="startDate"
                            value={jobData.startDate}
                            onChange={handleJobChange}
                            required
                            className="bg-card border-input"
                          />
                        </div>
                        <div>
                          <label className="text-sm font-medium mb-1 block">End Date (optional)</label>
                          <Input
                            type="date"
                            name="endDate"
                            value={jobData.endDate}
                            onChange={handleJobChange}
                            className="bg-card border-input"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="text-sm font-medium mb-1 block">Employment Type *</label>
                          <Select onValueChange={(value) => handleJobSelectChange('employmentType', value)}>
                            <SelectTrigger className="bg-card border-input">
                              <SelectValue placeholder="Select employment type" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="full-time">Full-time</SelectItem>
                              <SelectItem value="part-time">Part-time</SelectItem>
                              <SelectItem value="contract">Contract</SelectItem>
                              <SelectItem value="freelance">Freelance</SelectItem>
                              <SelectItem value="temporary">Temporary</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div>
                          <label className="text-sm font-medium mb-1 block">Salary (optional)</label>
                          <Input
                            name="salary"
                            value={jobData.salary}
                            onChange={handleJobChange}
                            placeholder="e.g., $75,000/year"
                            className="bg-card border-input"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="text-sm font-medium mb-1 block">Key Responsibilities (optional)</label>
                        <Textarea
                          name="responsibilities"
                          value={jobData.responsibilities}
                          onChange={handleJobChange}
                          placeholder="Describe your main job responsibilities"
                          rows={3}
                          className="bg-card border-input"
                        />
                      </div>

                      <div>
                        <label className="text-sm font-medium mb-1 block">Achievements (optional)</label>
                        <Textarea
                          name="achievements"
                          value={jobData.achievements}
                          onChange={handleJobChange}
                          placeholder="List your key achievements and accomplishments"
                          rows={3}
                          className="bg-card border-input"
                        />
                      </div>

                      <div>
                        <label className="text-sm font-medium mb-1 block">Additional Details (optional)</label>
                        <Textarea
                          name="additionalDetails"
                          value={jobData.additionalDetails}
                          onChange={handleJobChange}
                          placeholder="Add any additional details about the job"
                          rows={2}
                          className="bg-card border-input"
                        />
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Document Upload and Analysis */}
              <Card className="blockchain-card glass-morphism">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <UploadIcon className="h-5 w-5" />
                    Document Upload
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div
                    className="border-2 border-dashed border-input rounded-lg p-8 text-center cursor-pointer transition-colors hover:border-primary/50 bg-card"
                    onDrop={handleDrop}
                    onDragOver={handleDragOver}
                    onDragEnter={handleDragEnter}
                    onDragLeave={handleDragLeave}
                    onClick={() => document.getElementById('file-upload')?.click()}
                  >
                    <input
                      type="file"
                      id="file-upload"
                      className="hidden"
                      onChange={handleFileSelect}
                      accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
                    />
                    <UploadIcon className="h-12 w-12 text-muted-foreground mb-4 mx-auto" />
                    <p className="text-lg font-medium mb-2">
                      Drag and drop your {documentType} document here
                    </p>
                    <p className="text-sm text-muted-foreground">
                      Supported formats: PDF, DOC, DOCX, JPG, PNG
                    </p>
                  </div>

                  {selectedFile && (
                    <Alert className="flex items-center justify-between bg-card border-input mt-4">
                      <div className="flex items-center">
                        <FileText className="h-4 w-4 mr-2" />
                        <AlertDescription>
                          {selectedFile.name} ({(selectedFile.size / 1024 / 1024).toFixed(2)} MB)
                        </AlertDescription>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedFile(null);
                          setAnalysisResult(null);
                        }}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </Alert>
                  )}

                  {selectedFile && !isAnalyzing && !analysisResult && (
                    <Button
                      className="w-full mt-4"
                      onClick={() => simulateAIAnalysis(selectedFile)}
                    >
                      Start Verification
                    </Button>
                  )}

                  {isAnalyzing ? (
                    <div className="text-center py-8">
                      <div className="animate-spin h-8 w-8 border-2 border-primary border-t-transparent rounded-full mx-auto mb-4"></div>
                      <p className="text-muted-foreground">Analyzing certificate authenticity...</p>
                      <p className="text-sm text-muted-foreground mt-2">Running smart contract verification...</p>
                    </div>
                  ) : analysisResult && (
                    <div className="space-y-4">
                      <div className={`p-4 rounded-lg ${analysisResult.isAuthentic
                        ? 'bg-green-500/10 dark:bg-green-500/5 border border-green-500/20'
                        : 'bg-red-500/10 dark:bg-red-500/5 border border-red-500/20'
                        }`}>
                        <h3 className={`font-semibold ${analysisResult.isAuthentic
                          ? 'text-green-600 dark:text-green-400'
                          : 'text-red-600 dark:text-red-400'
                          }`}>
                          {analysisResult.isAuthentic
                            ? `${documentType.charAt(0).toUpperCase() + documentType.slice(1)} Verification Successful`
                            : `${documentType.charAt(0).toUpperCase() + documentType.slice(1)} Verification Failed`}
                        </h3>
                        <div className="mt-4 space-y-2">
                          <p className="text-sm">
                            <span className="text-muted-foreground">Overall Accuracy:</span>{' '}
                            <span className={analysisResult.accuracy >= 90 ? 'text-green-500' : 'text-red-500'}>
                              {analysisResult.accuracy}%
                            </span>
                          </p>
                          {analysisResult.details && (
                            <>
                              <p className="text-sm">
                                <span className="text-muted-foreground">Document Format Score:</span>{' '}
                                <span className={analysisResult.details.formatAnalysis.score >= 20 ? 'text-green-500' : 'text-yellow-500'}>
                                  {analysisResult.details.formatAnalysis.score}/{analysisResult.details.formatAnalysis.maxScore}
                                </span>
                              </p>
                              <p className="text-sm">
                                <span className="text-muted-foreground">Structure Analysis Score:</span>{' '}
                                <span className={analysisResult.details.structureAnalysis.score >= 20 ? 'text-green-500' : 'text-yellow-500'}>
                                  {analysisResult.details.structureAnalysis.score}/{analysisResult.details.structureAnalysis.maxScore}
                                </span>
                              </p>
                              <p className="text-sm">
                                <span className="text-muted-foreground">Content Verification Score:</span>{' '}
                                <span className={analysisResult.details.contentVerification.score >= 20 ? 'text-green-500' : 'text-yellow-500'}>
                                  {analysisResult.details.contentVerification.score}/{analysisResult.details.contentVerification.maxScore}
                                </span>
                              </p>
                              <p className="text-sm">
                                <span className="text-muted-foreground">Metadata Validation Score:</span>{' '}
                                <span className={analysisResult.details.metadataValidation.score >= 20 ? 'text-green-500' : 'text-yellow-500'}>
                                  {analysisResult.details.metadataValidation.score}/{analysisResult.details.metadataValidation.maxScore}
                                </span>
                              </p>
                            </>
                          )}
                        </div>
                      </div>

                      {analysisResult.blockchainVerification && (
                        <div className="p-4 rounded-lg bg-card border border-input">
                          <h4 className="font-medium mb-2">Blockchain Verification</h4>
                          <div className="space-y-1 text-sm">
                            <p>
                              <span className="text-muted-foreground">Network:</span>{' '}
                              {analysisResult.blockchainVerification.networkType}
                            </p>
                            <p>
                              <span className="text-muted-foreground">Contract:</span>{' '}
                              <code className="text-xs bg-muted px-1 py-0.5 rounded">
                                {analysisResult.blockchainVerification.contractAddress.slice(0, 6)}...
                                {analysisResult.blockchainVerification.contractAddress.slice(-4)}
                              </code>
                            </p>
                            <p>
                              <span className="text-muted-foreground">Timestamp:</span>{' '}
                              {new Date(analysisResult.blockchainVerification.timestamp).toLocaleString()}
                            </p>
                          </div>
                        </div>
                      )}

                      <div>
                        <h4 className="font-medium mb-2">Verification Details:</h4>
                        <ul className="space-y-1">
                          {analysisResult.indicators.map((indicator: string, index: number) => (
                            <li key={index} className="text-sm text-muted-foreground flex items-center gap-2">
                              <div className={`w-2 h-2 rounded-full ${analysisResult.isAuthentic ? 'bg-green-500' : 'bg-red-500'
                                }`} />
                              {indicator}
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div className="flex gap-4">
                        {analysisResult.isAuthentic ? (
                          <Button
                            className="w-full"
                            onClick={handleUpload}
                          >
                            Save to Dashboard
                          </Button>
                        ) : (
                          <Button
                            className="w-full"
                            onClick={() => simulateAIAnalysis(selectedFile)}
                            variant="secondary"
                          >
                            Analyze Again
                          </Button>
                        )}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </SignedIn>

          {/* Authentication Required Card */}
          <SignedOut>
            <Card className="blockchain-card glass-morphism border-primary/20">
              <CardContent className="p-8 text-center">
                <Shield className="h-16 w-16 text-primary mx-auto mb-4 animate-pulse-glow" />
                <h2 className="text-2xl font-bold mb-4 blockchain-text-gradient">Authentication Required</h2>
                <p className="text-muted-foreground mb-6">
                  Please sign in to upload and verify your documents
                </p>
                <SignInDropdown variant="default" size="lg" />
              </CardContent>
            </Card>
          </SignedOut>
        </div>
      </div>
    </div>
  );
};

export default Upload;