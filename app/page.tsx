'use client'

/**
 * PetMatch Adoption Compatibility System
 * Complete UI with 4 screens: Welcome, Assessment, Animal Profiles, Match Results
 */

import { useState } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Loader2, ChevronRight, ChevronLeft, Plus, X, Check, RefreshCw, Heart, Home, Clock, Zap, Award, AlertCircle } from 'lucide-react'
import { Progress } from '@/components/ui/progress'
import { Badge } from '@/components/ui/badge'

// TypeScript interfaces based on actual agent responses
interface DetailedBreakdown {
  lifestyle_fit: { score: number; explanation: string }
  energy_match: { score: number; explanation: string }
  environment_suitability: { score: number; explanation: string }
  experience_alignment: { score: number; explanation: string }
  special_needs_compatibility: { score: number; explanation: string }
}

interface RankedMatch {
  rank: number
  animal_name: string
  animal_id: string
  compatibility_percentage: number
  overall_recommendation: string
  top_compatibility_factors: string[]
  detailed_breakdown: DetailedBreakdown
  potential_challenges: string[]
  success_tips: string[]
}

interface MatchResponse {
  adopter_summary: {
    profile_overview: string
    key_characteristics: string[]
  }
  ranked_matches: RankedMatch[]
  matching_summary: {
    total_animals_evaluated: number
    highly_compatible_count: number
    recommended_count: number
    overall_assessment: string
  }
}

interface AssessmentData {
  // Lifestyle
  activityLevel: number
  timeAvailability: number
  noiseTolerance: number
  petTypesInterested: string[]
  dealBreakers: string[]
  livingSituation: string
  petExperience: string
}

interface AnimalProfile {
  id: string
  name: string
  species: string
  energyLevel: string
  behavioralProfile: string
  specialNeeds: string
  temperament: string
}

type Screen = 'welcome' | 'assessment' | 'animals' | 'results'
type AssessmentStep = 'lifestyle' | 'personality' | 'environment' | 'experience'

const MANAGER_AGENT_ID = '6985f4ca681396f89627be49'

export default function Home() {
  const [screen, setScreen] = useState<Screen>('welcome')
  const [assessmentStep, setAssessmentStep] = useState<AssessmentStep>('lifestyle')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Assessment form data
  const [assessmentData, setAssessmentData] = useState<AssessmentData>({
    activityLevel: 5,
    timeAvailability: 5,
    noiseTolerance: 5,
    petTypesInterested: [],
    dealBreakers: [],
    livingSituation: '',
    petExperience: '',
  })

  // Animal profiles
  const [animals, setAnimals] = useState<AnimalProfile[]>([])
  const [newAnimal, setNewAnimal] = useState<Partial<AnimalProfile>>({
    name: '',
    species: 'dog',
    energyLevel: 'medium',
    behavioralProfile: '',
    specialNeeds: '',
    temperament: '',
  })

  // Match results
  const [matchResults, setMatchResults] = useState<MatchResponse | null>(null)
  const [expandedMatch, setExpandedMatch] = useState<number | null>(null)
  const [sortBy, setSortBy] = useState<'compatibility' | 'species'>('compatibility')

  // Update assessment data with preservation
  const updateAssessment = (field: keyof AssessmentData, value: any) => {
    setAssessmentData(prev => ({ ...prev, [field]: value }))
  }

  // Toggle array selection
  const toggleSelection = (field: 'petTypesInterested' | 'dealBreakers', value: string) => {
    setAssessmentData(prev => {
      const current = prev[field]
      const updated = current.includes(value)
        ? current.filter(v => v !== value)
        : [...current, value]
      return { ...prev, [field]: updated }
    })
  }

  // Add animal profile
  const addAnimal = () => {
    if (!newAnimal.name || !newAnimal.behavioralProfile) {
      setError('Please fill in at least name and behavioral profile')
      return
    }

    const animal: AnimalProfile = {
      id: Date.now().toString(),
      name: newAnimal.name,
      species: newAnimal.species || 'dog',
      energyLevel: newAnimal.energyLevel || 'medium',
      behavioralProfile: newAnimal.behavioralProfile,
      specialNeeds: newAnimal.specialNeeds || '',
      temperament: newAnimal.temperament || '',
    }

    setAnimals(prev => [...prev, animal])
    setNewAnimal({
      name: '',
      species: 'dog',
      energyLevel: 'medium',
      behavioralProfile: '',
      specialNeeds: '',
      temperament: '',
    })
    setError(null)
  }

  // Remove animal
  const removeAnimal = (id: string) => {
    setAnimals(prev => prev.filter(a => a.id !== id))
  }

  // Submit to agent
  const submitForMatching = async () => {
    if (animals.length === 0) {
      setError('Please add at least one animal profile')
      return
    }

    setLoading(true)
    setError(null)

    // Construct message for agent
    const message = `
I am a potential pet adopter with the following profile:

LIFESTYLE ASSESSMENT:
- Activity Level: ${assessmentData.activityLevel}/10
- Daily Time Available: ${assessmentData.timeAvailability}/10 hours
- Noise Tolerance: ${assessmentData.noiseTolerance}/10
- Pet Types Interested In: ${assessmentData.petTypesInterested.join(', ') || 'Open to all'}
- Deal Breakers: ${assessmentData.dealBreakers.join(', ') || 'None specified'}

LIVING SITUATION:
${assessmentData.livingSituation}

PREVIOUS PET EXPERIENCE:
${assessmentData.petExperience}

AVAILABLE ANIMALS FOR MATCHING:
${animals.map((a, idx) => `
${idx + 1}. ${a.name} (${a.species})
   - Energy Level: ${a.energyLevel}
   - Behavioral Profile: ${a.behavioralProfile}
   - Special Needs: ${a.specialNeeds || 'None'}
   - Temperament: ${a.temperament || 'Not specified'}
`).join('\n')}

Please provide a comprehensive compatibility analysis with ranked matches.
`.trim()

    try {
      const result = await callAIAgent(message, MANAGER_AGENT_ID)

      if (result.success && result.response.status === 'success') {
        const data = result.response.result as MatchResponse
        setMatchResults(data)
        setScreen('results')
      } else {
        setError(result.error || result.response.message || 'Failed to get match results')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
    } finally {
      setLoading(false)
    }
  }

  // Get compatibility color
  const getCompatibilityColor = (percentage: number): string => {
    if (percentage >= 80) return 'text-green-600 bg-green-50 border-green-200'
    if (percentage >= 60) return 'text-yellow-600 bg-yellow-50 border-yellow-200'
    return 'text-red-600 bg-red-50 border-red-200'
  }

  // Get score color for breakdown
  const getScoreColor = (score: number): string => {
    if (score >= 80) return 'bg-green-500'
    if (score >= 60) return 'bg-yellow-500'
    return 'bg-red-500'
  }

  // Assessment step progress
  const steps: AssessmentStep[] = ['lifestyle', 'personality', 'environment', 'experience']
  const currentStepIndex = steps.indexOf(assessmentStep)
  const progressPercentage = ((currentStepIndex + 1) / steps.length) * 100

  // ============ SCREEN 1: WELCOME ============
  if (screen === 'welcome') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-purple-50 flex items-center justify-center p-4">
        <div className="max-w-4xl w-full text-center space-y-8">
          <div className="space-y-4">
            <h1 className="text-5xl font-bold text-gray-900">
              Find Your Perfect Pet Match
            </h1>
            <p className="text-xl text-gray-600">
              Smart compatibility matching for happier adoptions
            </p>
          </div>

          <div className="bg-white rounded-2xl shadow-lg p-8 my-8">
            <div className="w-full h-64 bg-gradient-to-br from-purple-100 to-blue-100 rounded-xl flex items-center justify-center mb-8">
              <div className="text-center space-y-2">
                <Heart className="w-24 h-24 mx-auto text-purple-500" />
                <p className="text-gray-600 font-medium">Happy Pet-Owner Pairs</p>
              </div>
            </div>

            <div className="grid md:grid-cols-3 gap-6 mb-8">
              <div className="text-center space-y-2">
                <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center mx-auto">
                  <Check className="w-6 h-6 text-green-600" />
                </div>
                <h3 className="font-semibold text-gray-900">Better Matches</h3>
                <p className="text-sm text-gray-600">AI-powered compatibility analysis</p>
              </div>

              <div className="text-center space-y-2">
                <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center mx-auto">
                  <RefreshCw className="w-6 h-6 text-blue-600" />
                </div>
                <h3 className="font-semibold text-gray-900">Fewer Returns</h3>
                <p className="text-sm text-gray-600">Data-driven match predictions</p>
              </div>

              <div className="text-center space-y-2">
                <div className="w-12 h-12 bg-purple-100 rounded-full flex items-center justify-center mx-auto">
                  <Heart className="w-6 h-6 text-purple-600" />
                </div>
                <h3 className="font-semibold text-gray-900">Happier Pets</h3>
                <p className="text-sm text-gray-600">Find the perfect home fit</p>
              </div>
            </div>

            <Button
              size="lg"
              className="w-full md:w-auto px-8"
              onClick={() => setScreen('assessment')}
            >
              Start Assessment <ChevronRight className="ml-2 w-5 h-5" />
            </Button>
          </div>
        </div>
      </div>
    )
  }

  // ============ SCREEN 2: LIFESTYLE ASSESSMENT ============
  if (screen === 'assessment') {
    return (
      <div className="min-h-screen bg-gray-50 p-4 py-8">
        <div className="max-w-3xl mx-auto space-y-6">
          <div className="text-center space-y-2">
            <h2 className="text-3xl font-bold text-gray-900">Lifestyle Assessment</h2>
            <p className="text-gray-600">Help us understand your lifestyle and preferences</p>
          </div>

          {/* Progress Stepper */}
          <Card>
            <CardContent className="pt-6">
              <div className="space-y-2">
                <div className="flex justify-between text-sm font-medium">
                  {steps.map((step, idx) => (
                    <div
                      key={step}
                      className={`capitalize ${idx === currentStepIndex ? 'text-blue-600' : idx < currentStepIndex ? 'text-green-600' : 'text-gray-400'}`}
                    >
                      {step}
                    </div>
                  ))}
                </div>
                <Progress value={progressPercentage} className="h-2" />
              </div>
            </CardContent>
          </Card>

          {/* Question Card */}
          <Card>
            <CardHeader>
              <CardTitle className="capitalize">{assessmentStep} Questions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {assessmentStep === 'lifestyle' && (
                <>
                  <div className="space-y-2">
                    <Label>Activity Level (1-10)</Label>
                    <div className="flex items-center gap-4">
                      <Input
                        type="range"
                        min="1"
                        max="10"
                        value={assessmentData.activityLevel}
                        onChange={(e) => updateAssessment('activityLevel', parseInt(e.target.value))}
                        className="flex-1"
                      />
                      <span className="font-semibold text-lg w-8 text-center">{assessmentData.activityLevel}</span>
                    </div>
                    <p className="text-sm text-gray-500">How active is your daily lifestyle?</p>
                  </div>

                  <div className="space-y-2">
                    <Label>Daily Time Availability (hours)</Label>
                    <div className="flex items-center gap-4">
                      <Input
                        type="range"
                        min="1"
                        max="10"
                        value={assessmentData.timeAvailability}
                        onChange={(e) => updateAssessment('timeAvailability', parseInt(e.target.value))}
                        className="flex-1"
                      />
                      <span className="font-semibold text-lg w-8 text-center">{assessmentData.timeAvailability}</span>
                    </div>
                    <p className="text-sm text-gray-500">How many hours per day can you dedicate to pet care?</p>
                  </div>
                </>
              )}

              {assessmentStep === 'personality' && (
                <>
                  <div className="space-y-2">
                    <Label>Noise Tolerance (1-10)</Label>
                    <div className="flex items-center gap-4">
                      <Input
                        type="range"
                        min="1"
                        max="10"
                        value={assessmentData.noiseTolerance}
                        onChange={(e) => updateAssessment('noiseTolerance', parseInt(e.target.value))}
                        className="flex-1"
                      />
                      <span className="font-semibold text-lg w-8 text-center">{assessmentData.noiseTolerance}</span>
                    </div>
                    <p className="text-sm text-gray-500">How comfortable are you with barking/meowing?</p>
                  </div>

                  <div className="space-y-2">
                    <Label>Pet Types Interested In</Label>
                    <div className="flex flex-wrap gap-2">
                      {['Dogs', 'Cats', 'Small Animals', 'Birds', 'Reptiles'].map(type => (
                        <Badge
                          key={type}
                          variant={assessmentData.petTypesInterested.includes(type) ? 'default' : 'outline'}
                          className="cursor-pointer"
                          onClick={() => toggleSelection('petTypesInterested', type)}
                        >
                          {assessmentData.petTypesInterested.includes(type) && <Check className="w-3 h-3 mr-1" />}
                          {type}
                        </Badge>
                      ))}
                    </div>
                  </div>
                </>
              )}

              {assessmentStep === 'environment' && (
                <>
                  <div className="space-y-2">
                    <Label>Living Situation</Label>
                    <Textarea
                      placeholder="Describe your living situation (apartment/house, yard size, roommates, etc.)"
                      value={assessmentData.livingSituation}
                      onChange={(e) => updateAssessment('livingSituation', e.target.value)}
                      rows={4}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label>Deal Breakers</Label>
                    <div className="flex flex-wrap gap-2">
                      {['High Energy', 'Shedding', 'Special Needs', 'Large Size', 'Aggressive Tendencies'].map(breaker => (
                        <Badge
                          key={breaker}
                          variant={assessmentData.dealBreakers.includes(breaker) ? 'destructive' : 'outline'}
                          className="cursor-pointer"
                          onClick={() => toggleSelection('dealBreakers', breaker)}
                        >
                          {assessmentData.dealBreakers.includes(breaker) && <X className="w-3 h-3 mr-1" />}
                          {breaker}
                        </Badge>
                      ))}
                    </div>
                  </div>
                </>
              )}

              {assessmentStep === 'experience' && (
                <>
                  <div className="space-y-2">
                    <Label>Previous Pet Experience</Label>
                    <Textarea
                      placeholder="Tell us about your previous experience with pets (breeds, training, challenges, etc.)"
                      value={assessmentData.petExperience}
                      onChange={(e) => updateAssessment('petExperience', e.target.value)}
                      rows={6}
                    />
                  </div>
                </>
              )}
            </CardContent>
          </Card>

          {/* Navigation Buttons */}
          <div className="flex justify-between">
            <Button
              variant="outline"
              onClick={() => {
                const currentIdx = steps.indexOf(assessmentStep)
                if (currentIdx > 0) {
                  setAssessmentStep(steps[currentIdx - 1])
                } else {
                  setScreen('welcome')
                }
              }}
            >
              <ChevronLeft className="w-4 h-4 mr-2" /> Back
            </Button>

            <Button
              onClick={() => {
                const currentIdx = steps.indexOf(assessmentStep)
                if (currentIdx < steps.length - 1) {
                  setAssessmentStep(steps[currentIdx + 1])
                } else {
                  setScreen('animals')
                }
              }}
            >
              Continue <ChevronRight className="w-4 h-4 ml-2" />
            </Button>
          </div>
        </div>
      </div>
    )
  }

  // ============ SCREEN 3: ANIMAL PROFILES ============
  if (screen === 'animals') {
    return (
      <div className="min-h-screen bg-gray-50 p-4 py-8">
        <div className="max-w-6xl mx-auto space-y-6">
          <div className="text-center space-y-2">
            <h2 className="text-3xl font-bold text-gray-900">Available Animals</h2>
            <p className="text-gray-600">Add the animals you want to match with your profile</p>
          </div>

          {error && (
            <Card className="border-red-200 bg-red-50">
              <CardContent className="pt-6">
                <div className="flex items-center gap-2 text-red-800">
                  <AlertCircle className="w-5 h-5" />
                  <p>{error}</p>
                </div>
              </CardContent>
            </Card>
          )}

          <div className="grid md:grid-cols-2 gap-6">
            {/* Add Animal Form */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Plus className="w-5 h-5" />
                  Add Animal Profile
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label>Name</Label>
                  <Input
                    placeholder="Animal name"
                    value={newAnimal.name}
                    onChange={(e) => setNewAnimal(prev => ({ ...prev, name: e.target.value }))}
                  />
                </div>

                <div className="space-y-2">
                  <Label>Species</Label>
                  <select
                    className="w-full px-3 py-2 border rounded-md"
                    value={newAnimal.species}
                    onChange={(e) => setNewAnimal(prev => ({ ...prev, species: e.target.value }))}
                  >
                    <option value="dog">Dog</option>
                    <option value="cat">Cat</option>
                    <option value="rabbit">Rabbit</option>
                    <option value="bird">Bird</option>
                    <option value="other">Other</option>
                  </select>
                </div>

                <div className="space-y-2">
                  <Label>Energy Level</Label>
                  <select
                    className="w-full px-3 py-2 border rounded-md"
                    value={newAnimal.energyLevel}
                    onChange={(e) => setNewAnimal(prev => ({ ...prev, energyLevel: e.target.value }))}
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>
                </div>

                <div className="space-y-2">
                  <Label>Behavioral Profile</Label>
                  <Textarea
                    placeholder="Describe behavioral traits, training level, social behavior..."
                    value={newAnimal.behavioralProfile}
                    onChange={(e) => setNewAnimal(prev => ({ ...prev, behavioralProfile: e.target.value }))}
                    rows={3}
                  />
                </div>

                <div className="space-y-2">
                  <Label>Special Needs (optional)</Label>
                  <Input
                    placeholder="Medical conditions, dietary restrictions..."
                    value={newAnimal.specialNeeds}
                    onChange={(e) => setNewAnimal(prev => ({ ...prev, specialNeeds: e.target.value }))}
                  />
                </div>

                <div className="space-y-2">
                  <Label>Temperament Notes (optional)</Label>
                  <Input
                    placeholder="Playful, calm, anxious, friendly..."
                    value={newAnimal.temperament}
                    onChange={(e) => setNewAnimal(prev => ({ ...prev, temperament: e.target.value }))}
                  />
                </div>

                <Button onClick={addAnimal} className="w-full">
                  <Plus className="w-4 h-4 mr-2" />
                  Add Animal
                </Button>
              </CardContent>
            </Card>

            {/* Animal Cards Grid */}
            <div className="space-y-4">
              <h3 className="font-semibold text-lg">Animals to Match ({animals.length})</h3>

              {animals.length === 0 ? (
                <Card className="border-dashed">
                  <CardContent className="pt-6 text-center text-gray-500">
                    <p>No animals added yet. Add at least one animal to continue.</p>
                  </CardContent>
                </Card>
              ) : (
                <div className="space-y-4 max-h-[600px] overflow-y-auto">
                  {animals.map(animal => (
                    <Card key={animal.id}>
                      <CardContent className="pt-6">
                        <div className="flex justify-between items-start mb-3">
                          <div>
                            <h4 className="font-semibold text-lg">{animal.name}</h4>
                            <p className="text-sm text-gray-500 capitalize">{animal.species}</p>
                          </div>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => removeAnimal(animal.id)}
                          >
                            <X className="w-4 h-4" />
                          </Button>
                        </div>

                        <div className="space-y-2 text-sm">
                          <div className="flex gap-2">
                            <Badge variant="outline" className="capitalize">
                              <Zap className="w-3 h-3 mr-1" />
                              {animal.energyLevel} Energy
                            </Badge>
                          </div>

                          <div>
                            <span className="font-medium">Behavior:</span> {animal.behavioralProfile}
                          </div>

                          {animal.specialNeeds && (
                            <div>
                              <span className="font-medium">Special Needs:</span> {animal.specialNeeds}
                            </div>
                          )}

                          {animal.temperament && (
                            <div>
                              <span className="font-medium">Temperament:</span> {animal.temperament}
                            </div>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Navigation */}
          <div className="flex justify-between">
            <Button
              variant="outline"
              onClick={() => setScreen('assessment')}
            >
              <ChevronLeft className="w-4 h-4 mr-2" /> Back to Assessment
            </Button>

            <Button
              onClick={submitForMatching}
              disabled={loading || animals.length === 0}
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Analyzing Matches...
                </>
              ) : (
                <>
                  Get Match Results <ChevronRight className="w-4 h-4 ml-2" />
                </>
              )}
            </Button>
          </div>
        </div>
      </div>
    )
  }

  // ============ SCREEN 4: MATCH RESULTS ============
  if (screen === 'results' && matchResults) {
    const sortedMatches = [...matchResults.ranked_matches].sort((a, b) => {
      if (sortBy === 'compatibility') {
        return b.compatibility_percentage - a.compatibility_percentage
      }
      return 0
    })

    const topThree = sortedMatches.slice(0, 3)

    return (
      <div className="min-h-screen bg-gray-50 p-4 py-8">
        <div className="max-w-7xl mx-auto space-y-6">
          <div className="text-center space-y-2">
            <h2 className="text-3xl font-bold text-gray-900">Your Perfect Matches</h2>
            <p className="text-gray-600">AI-powered compatibility analysis complete</p>
          </div>

          {error && (
            <Card className="border-red-200 bg-red-50">
              <CardContent className="pt-6">
                <div className="flex items-center gap-2 text-red-800">
                  <AlertCircle className="w-5 h-5" />
                  <p>{error}</p>
                </div>
              </CardContent>
            </Card>
          )}

          <div className="grid lg:grid-cols-4 gap-6">
            {/* Left Sidebar - Top 3 Summary */}
            <Card className="lg:col-span-1">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Award className="w-5 h-5 text-yellow-500" />
                  Top 3 Matches
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {topThree.map(match => (
                  <div
                    key={match.rank}
                    className={`p-3 rounded-lg border-2 cursor-pointer transition-all ${
                      expandedMatch === match.rank
                        ? 'border-blue-500 bg-blue-50'
                        : 'border-gray-200 hover:border-blue-300'
                    }`}
                    onClick={() => setExpandedMatch(expandedMatch === match.rank ? null : match.rank)}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-semibold">#{match.rank}</span>
                      <Badge className={getCompatibilityColor(match.compatibility_percentage)}>
                        {match.compatibility_percentage}%
                      </Badge>
                    </div>
                    <div className="font-medium">{match.animal_name}</div>
                    <div className="text-xs text-gray-500 capitalize mt-1">
                      {match.overall_recommendation}
                    </div>
                  </div>
                ))}

                <div className="pt-4 border-t space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Total Evaluated:</span>
                    <span className="font-semibold">{matchResults.matching_summary.total_animals_evaluated}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Highly Compatible:</span>
                    <span className="font-semibold text-green-600">
                      {matchResults.matching_summary.highly_compatible_count}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Recommended:</span>
                    <span className="font-semibold text-blue-600">
                      {matchResults.matching_summary.recommended_count}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Main Content - Full Match List */}
            <div className="lg:col-span-3 space-y-6">
              {/* Adopter Summary */}
              <Card className="bg-gradient-to-br from-purple-50 to-blue-50 border-purple-200">
                <CardHeader>
                  <CardTitle>Your Profile Summary</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <p className="text-gray-700">{matchResults.adopter_summary.profile_overview}</p>
                  <div className="flex flex-wrap gap-2">
                    {matchResults.adopter_summary.key_characteristics.map((char, idx) => (
                      <Badge key={idx} variant="secondary">
                        {char}
                      </Badge>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {/* Overall Assessment */}
              <Card>
                <CardHeader>
                  <CardTitle>Overall Assessment</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-gray-700">{matchResults.matching_summary.overall_assessment}</p>
                </CardContent>
              </Card>

              {/* Filters */}
              <div className="flex gap-2">
                <Button
                  variant={sortBy === 'compatibility' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setSortBy('compatibility')}
                >
                  Sort by Compatibility
                </Button>
              </div>

              {/* Match Cards */}
              <div className="space-y-4">
                {sortedMatches.map(match => (
                  <Card key={match.rank} className="overflow-hidden">
                    <CardHeader className="bg-white">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-3 mb-2">
                            <Badge variant="outline" className="text-lg px-3 py-1">
                              #{match.rank}
                            </Badge>
                            <CardTitle className="text-2xl">{match.animal_name}</CardTitle>
                          </div>
                          <CardDescription className="capitalize">
                            {match.overall_recommendation}
                          </CardDescription>
                        </div>

                        <div className={`text-center px-4 py-2 rounded-lg border-2 ${getCompatibilityColor(match.compatibility_percentage)}`}>
                          <div className="text-3xl font-bold">{match.compatibility_percentage}%</div>
                          <div className="text-xs">Match</div>
                        </div>
                      </div>
                    </CardHeader>

                    <CardContent className="pt-6 space-y-4">
                      {/* Top Factors */}
                      <div>
                        <h4 className="font-semibold mb-2 flex items-center gap-2">
                          <Check className="w-4 h-4 text-green-600" />
                          Top Compatibility Factors
                        </h4>
                        <div className="flex flex-wrap gap-2">
                          {match.top_compatibility_factors.map((factor, idx) => (
                            <Badge key={idx} variant="secondary" className="bg-green-50 text-green-700">
                              {factor}
                            </Badge>
                          ))}
                        </div>
                      </div>

                      {/* Expandable Details */}
                      <div>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setExpandedMatch(expandedMatch === match.rank ? null : match.rank)}
                          className="w-full"
                        >
                          {expandedMatch === match.rank ? 'Hide' : 'Show'} Detailed Breakdown
                          <ChevronRight className={`w-4 h-4 ml-2 transition-transform ${expandedMatch === match.rank ? 'rotate-90' : ''}`} />
                        </Button>
                      </div>

                      {expandedMatch === match.rank && (
                        <div className="space-y-4 pt-4 border-t">
                          {/* Compatibility Meter */}
                          <div>
                            <h4 className="font-semibold mb-3">Compatibility Breakdown</h4>
                            <div className="space-y-3">
                              {Object.entries(match.detailed_breakdown).map(([key, data]) => (
                                <div key={key} className="space-y-1">
                                  <div className="flex justify-between text-sm">
                                    <span className="capitalize font-medium">
                                      {key.replace(/_/g, ' ')}
                                    </span>
                                    <span className="font-semibold">{data.score}%</span>
                                  </div>
                                  <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                                    <div
                                      className={`h-full ${getScoreColor(data.score)} transition-all`}
                                      style={{ width: `${data.score}%` }}
                                    />
                                  </div>
                                  <p className="text-xs text-gray-600">{data.explanation}</p>
                                </div>
                              ))}
                            </div>
                          </div>

                          {/* Potential Challenges */}
                          {match.potential_challenges.length > 0 && (
                            <div>
                              <h4 className="font-semibold mb-2 flex items-center gap-2">
                                <AlertCircle className="w-4 h-4 text-orange-600" />
                                Potential Challenges
                              </h4>
                              <ul className="space-y-1">
                                {match.potential_challenges.map((challenge, idx) => (
                                  <li key={idx} className="text-sm text-gray-700 flex items-start gap-2">
                                    <span className="text-orange-500 mt-1">•</span>
                                    <span>{challenge}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}

                          {/* Success Tips */}
                          {match.success_tips.length > 0 && (
                            <div>
                              <h4 className="font-semibold mb-2 flex items-center gap-2">
                                <Check className="w-4 h-4 text-blue-600" />
                                Success Tips
                              </h4>
                              <ul className="space-y-1">
                                {match.success_tips.map((tip, idx) => (
                                  <li key={idx} className="text-sm text-gray-700 flex items-start gap-2">
                                    <span className="text-blue-500 mt-1">•</span>
                                    <span>{tip}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}
                        </div>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </div>

              {/* Action Buttons */}
              <div className="flex gap-4">
                <Button
                  variant="outline"
                  onClick={() => {
                    setMatchResults(null)
                    setExpandedMatch(null)
                    setScreen('animals')
                  }}
                >
                  Adjust Animal Profiles
                </Button>

                <Button
                  variant="outline"
                  onClick={() => {
                    setMatchResults(null)
                    setExpandedMatch(null)
                    setScreen('assessment')
                  }}
                >
                  Adjust Preferences
                </Button>

                <Button
                  onClick={() => {
                    setScreen('welcome')
                    setMatchResults(null)
                    setExpandedMatch(null)
                    setAssessmentStep('lifestyle')
                    setAnimals([])
                    setAssessmentData({
                      activityLevel: 5,
                      timeAvailability: 5,
                      noiseTolerance: 5,
                      petTypesInterested: [],
                      dealBreakers: [],
                      livingSituation: '',
                      petExperience: '',
                    })
                  }}
                >
                  Start New Assessment
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return null
}
