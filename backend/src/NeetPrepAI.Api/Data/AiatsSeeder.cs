using NeetPrepAI.Core.Entities;
using NeetPrepAI.Infrastructure.Data;

namespace NeetPrepAI.Api.Data;

public static class AiatsSeeder
{
    public static async Task SeedAsync(AppDbContext db)
    {
        if (db.TestSchedules.Any()) return;

        var schedules = new List<TestSchedule>
        {
            new() { TestCode="UT-1",  TestType="UT",    TestDate=new DateTime(2026,8,2,8,30,0,DateTimeKind.Utc),
                PhysicsTopics="Units & Measurements, Motion in a Straight Line",
                ChemistryTopics="Structure of Atom, Some Basic Concepts of Chemistry",
                BotanyTopics="Cell: The Unit of Life, Cell Cycle and Cell Division",
                ZoologyTopics="Structural Organisation in Animals - Animal Tissues, Biomolecules" },

            new() { TestCode="UT-2",  TestType="UT",    TestDate=new DateTime(2026,8,12,8,30,0,DateTimeKind.Utc),
                PhysicsTopics="Motion in a Plane, Laws of Motion",
                ChemistryTopics="Classification of Elements and Periodicity in Properties, Chemical Bonding and Molecular Structure",
                BotanyTopics="Biological Classification, The Living World",
                ZoologyTopics="Breathing and Exchange of Gases, Body Fluids and Circulation" },

            new() { TestCode="UT-3",  TestType="UT",    TestDate=new DateTime(2026,8,23,8,30,0,DateTimeKind.Utc),
                PhysicsTopics="Work, Energy and Power, System of Particles and Rotational Motion",
                ChemistryTopics="Thermodynamics",
                BotanyTopics="Morphology of Flowering Plants, Anatomy of Flowering Plants",
                ZoologyTopics="Excretory Products and their Elimination, Locomotion & Movement" },

            new() { TestCode="PT-1",  TestType="PT",    TestDate=new DateTime(2026,8,30,8,30,0,DateTimeKind.Utc),
                PhysicsTopics="Topics covered from UT-1 to UT-3",
                ChemistryTopics="Topics covered from UT-1 to UT-3",
                BotanyTopics="Topics covered from UT-1 to UT-3",
                ZoologyTopics="Topics covered from UT-1 to UT-3" },

            new() { TestCode="UT-4",  TestType="UT",    TestDate=new DateTime(2026,9,9,8,30,0,DateTimeKind.Utc),
                PhysicsTopics="Gravitation, Mechanical Properties of Solids, Mechanical Properties of Fluids",
                ChemistryTopics="Equilibrium, Redox Reactions, Electrochemistry",
                BotanyTopics="Plant Kingdom, Photosynthesis in Higher Plants",
                ZoologyTopics="Neural Control & Coordination, Chemical Coordination & Integration" },

            new() { TestCode="UT-5",  TestType="UT",    TestDate=new DateTime(2026,9,20,8,30,0,DateTimeKind.Utc),
                PhysicsTopics="Thermal Properties of Matter, Thermodynamics, Kinetic Theory",
                ChemistryTopics="Solutions, Chemical Kinetics",
                BotanyTopics="Respiration in Plants, Plant Growth and Development",
                ZoologyTopics="Animal Kingdom (General Account & Non Chordates), Animal Kingdom (Chordates)" },

            new() { TestCode="UT-6",  TestType="UT",    TestDate=new DateTime(2026,9,30,8,30,0,DateTimeKind.Utc),
                PhysicsTopics="Oscillations, Waves",
                ChemistryTopics="Organic Chemistry - Some Basic Principles and Techniques, Hydrocarbons, Haloalkanes and Haloarenes",
                BotanyTopics="Sexual Reproduction in Flowering Plants, Principles of Inheritance & Variation",
                ZoologyTopics="Structural Organisation in Animals (Animal Morphology)" },

            new() { TestCode="PT-2",  TestType="PT",    TestDate=new DateTime(2026,10,7,8,30,0,DateTimeKind.Utc),
                PhysicsTopics="Topics covered from UT-4 to UT-6",
                ChemistryTopics="Topics covered from UT-4 to UT-6",
                BotanyTopics="Topics covered from UT-4 to UT-6",
                ZoologyTopics="Topics covered from UT-4 to UT-6" },

            new() { TestCode="CT-1",  TestType="CT",    TestDate=new DateTime(2026,10,14,8,30,0,DateTimeKind.Utc),
                PhysicsTopics="Cumulative: UT-1 to UT-6",
                ChemistryTopics="Cumulative: UT-1 to UT-6",
                BotanyTopics="Cumulative: UT-1 to UT-6",
                ZoologyTopics="Cumulative: UT-1 to UT-6" },

            new() { TestCode="UT-7",  TestType="UT",    TestDate=new DateTime(2026,10,21,8,30,0,DateTimeKind.Utc),
                PhysicsTopics="Electric Charges and Field, Electrostatic Potential and Capacitance, Current Electricity",
                ChemistryTopics="Alcohols, Phenols and Ethers, Aldehydes, Ketones and Carboxylic Acids",
                BotanyTopics="Molecular Basis of Inheritance",
                ZoologyTopics="Human Reproduction, Reproductive Health" },

            new() { TestCode="AIATS PT-1", TestType="AIATS", TestDate=new DateTime(2026,10,25,8,30,0,DateTimeKind.Utc),
                PhysicsTopics="Units & Measurements, Motion in a Straight Line, Motion in a Plane",
                ChemistryTopics="Some Basic Concepts of Chemistry, Structure of Atom",
                BotanyTopics="Cell: the Unit of Life, Cell Cycle and Cell Division, The Living World",
                ZoologyTopics="Structural Organisation in Animals - Animal Tissues, Biomolecules" },

            new() { TestCode="AIATS-1", TestType="AIATS", TestDate=new DateTime(2026,11,1,8,30,0,DateTimeKind.Utc),
                PhysicsTopics="Units & Measurements, Motion in a Straight Line, Motion in a Plane",
                ChemistryTopics="Some Basic Concepts of Chemistry, Structure of Atom",
                BotanyTopics="Cell: the Unit of Life, Cell Cycle and Cell Division, The Living World",
                ZoologyTopics="Structural Organisation in Animals - Animal Tissues, Biomolecules" },

            new() { TestCode="UT-8",  TestType="UT",    TestDate=new DateTime(2026,11,15,8,30,0,DateTimeKind.Utc),
                PhysicsTopics="Moving Charges & Magnetism, Magnetism and Matter",
                ChemistryTopics="Amines (Organic Compound containing Nitrogen), The d- & f-Block Elements",
                BotanyTopics="Microbes in Human Welfare, Organisms and Populations",
                ZoologyTopics="Human Health & Disease, Evolution" },

            new() { TestCode="AIATS-2", TestType="AIATS", TestDate=new DateTime(2026,11,29,8,30,0,DateTimeKind.Utc),
                PhysicsTopics="Laws of Motion, Work, Energy and Power",
                ChemistryTopics="Classification of Elements and Periodicity in Properties, Chemical Bonding and Molecular Structure",
                BotanyTopics="Biological Classification, Morphology of Flowering Plants",
                ZoologyTopics="Breathing & Exchange of Gases, Body Fluids & Circulation" },

            new() { TestCode="PT-3",  TestType="PT",    TestDate=new DateTime(2026,12,13,8,30,0,DateTimeKind.Utc),
                PhysicsTopics="Topics covered from UT-7 to UT-8",
                ChemistryTopics="Topics covered from UT-7 to UT-8",
                BotanyTopics="Topics covered from UT-7 to UT-8",
                ZoologyTopics="Topics covered from UT-7 to UT-8" },

            new() { TestCode="AIATS-3", TestType="AIATS", TestDate=new DateTime(2026,12,27,8,30,0,DateTimeKind.Utc),
                PhysicsTopics="System of Particles and Rotational Motion, Gravitation, Mechanical Properties of Solids, Mechanical Properties of Fluids",
                ChemistryTopics="Thermodynamics, Equilibrium, Redox Reactions, Electrochemistry",
                BotanyTopics="Anatomy of Flowering Plants, Plant Kingdom",
                ZoologyTopics="Excretory Products & their Elimination, Locomotion & Movement, Neural Control & Coordination" },

            new() { TestCode="UT-9",  TestType="UT",    TestDate=new DateTime(2027,1,3,8,30,0,DateTimeKind.Utc),
                PhysicsTopics="Electromagnetic Induction, Alternating Current, Electromagnetic Waves, Ray Optics & Optical Instruments",
                ChemistryTopics="Coordination Compounds, Biomolecules",
                BotanyTopics="Ecosystem",
                ZoologyTopics="Biotechnology - Principles and Processes" },

            new() { TestCode="AIATS-4", TestType="AIATS", TestDate=new DateTime(2027,1,17,8,30,0,DateTimeKind.Utc),
                PhysicsTopics="Thermal Properties of Matter, Thermodynamics, Kinetic Theory, Oscillations, Waves",
                ChemistryTopics="Solutions, Chemical Kinetics, Organic Chemistry - Some Basic Principles and Techniques",
                BotanyTopics="Photosynthesis in Higher Plants, Respiration in Plants, Plant Growth & Development",
                ZoologyTopics="Chemical Coordination & Integration, Animal Kingdom, Structural Organisation in Animals - Animal Morphology" },

            new() { TestCode="UT-10", TestType="UT",    TestDate=new DateTime(2027,1,31,8,30,0,DateTimeKind.Utc),
                PhysicsTopics="Wave Optics, Dual Nature of Radiation and Matter, Atoms",
                ChemistryTopics="The p-Block Elements, Principles Related to Practical Chemistry",
                BotanyTopics="Biodiversity and Conservation",
                ZoologyTopics="Biotechnology and its Applications, Evolution" },

            new() { TestCode="AIATS-5", TestType="AIATS", TestDate=new DateTime(2027,2,7,8,30,0,DateTimeKind.Utc),
                PhysicsTopics="Electric Charges & Fields, Electrostatic Potential and Capacitance, Current Electricity",
                ChemistryTopics="Hydrocarbons, Haloalkanes and Haloarenes, Alcohols, Phenols and Ethers, Aldehydes, Ketones and Carboxylic Acids",
                BotanyTopics="Sexual Reproduction in Flowering Plants, Principles of Inheritance & Variation",
                ZoologyTopics="Human Reproduction, Reproductive Health" },

            new() { TestCode="UT-11", TestType="UT",    TestDate=new DateTime(2027,2,21,8,30,0,DateTimeKind.Utc),
                PhysicsTopics="Nuclei, Semiconductor, Experimental Skills",
                ChemistryTopics="The p-Block Elements, Equilibrium, Aldehydes, Ketones & Carboxylic Acids",
                BotanyTopics="Organisms and Populations, Ecosystem, Biodiversity and Conservation",
                ZoologyTopics="Biotechnology - Principles & Processes, Biotechnology & its Applications, Human Reproduction" },

            new() { TestCode="AIATS-6", TestType="AIATS", TestDate=new DateTime(2027,3,7,8,30,0,DateTimeKind.Utc),
                PhysicsTopics="Moving Charges and Magnetism, Magnetism and Matter, Electromagnetic Induction, Alternating Current, Electromagnetic Waves",
                ChemistryTopics="Amines, The d & f-Block Elements, Coordination Compounds",
                BotanyTopics="Molecular Basis of Inheritance, Microbes in Human Welfare",
                ZoologyTopics="Evolution, Human Health & Disease" },

            new() { TestCode="PT-4",  TestType="PT",    TestDate=new DateTime(2027,3,14,8,30,0,DateTimeKind.Utc),
                PhysicsTopics="Topics covered from UT-9 to UT-11",
                ChemistryTopics="Topics covered from UT-9 to UT-11",
                BotanyTopics="Topics covered from UT-9 to UT-11",
                ZoologyTopics="Topics covered from UT-9 to UT-11" },

            new() { TestCode="AIATS-7", TestType="AIATS", TestDate=new DateTime(2027,3,21,8,30,0,DateTimeKind.Utc),
                PhysicsTopics="Ray Optics & Optical Instruments, Wave Optics, Dual Nature of Matter and Radiation, Atoms, Nuclei, Semiconductors, Experimental Skills",
                ChemistryTopics="The p-Block Elements, Biomolecules, Principles Related to Practical Chemistry",
                BotanyTopics="Organisms and Populations, Ecosystem, Biodiversity and Conservation",
                ZoologyTopics="Biotechnology - Principles and Processes, Biotechnology and its Applications" },

            new() { TestCode="FST-1", TestType="FST",   TestDate=new DateTime(2027,3,26,8,30,0,DateTimeKind.Utc),
                PhysicsTopics="Complete Syllabus - NEET Pattern (Class XI & XII)",
                ChemistryTopics="Complete Syllabus - NEET Pattern (Class XI & XII)",
                BotanyTopics="Complete Syllabus - NEET Pattern (Class XI & XII)",
                ZoologyTopics="Complete Syllabus - NEET Pattern (Class XI & XII)", IsFullSyllabus=true },

            new() { TestCode="AIATS-8", TestType="AIATS", TestDate=new DateTime(2027,4,4,8,30,0,DateTimeKind.Utc),
                PhysicsTopics="Complete Syllabus - NEET Pattern (Class XI & XII)",
                ChemistryTopics="Complete Syllabus - NEET Pattern (Class XI & XII)",
                BotanyTopics="Complete Syllabus - NEET Pattern (Class XI & XII)",
                ZoologyTopics="Complete Syllabus - NEET Pattern (Class XI & XII)", IsFullSyllabus=true },

            new() { TestCode="FST-2", TestType="FST",   TestDate=new DateTime(2027,4,9,8,30,0,DateTimeKind.Utc),
                PhysicsTopics="Complete Syllabus - NEET Pattern (Class XI & XII)",
                ChemistryTopics="Complete Syllabus - NEET Pattern (Class XI & XII)",
                BotanyTopics="Complete Syllabus - NEET Pattern (Class XI & XII)",
                ZoologyTopics="Complete Syllabus - NEET Pattern (Class XI & XII)", IsFullSyllabus=true },

            new() { TestCode="AIATS-9", TestType="AIATS", TestDate=new DateTime(2027,4,11,8,30,0,DateTimeKind.Utc),
                PhysicsTopics="Complete Syllabus - NEET Pattern (Class XI & XII)",
                ChemistryTopics="Complete Syllabus - NEET Pattern (Class XI & XII)",
                BotanyTopics="Complete Syllabus - NEET Pattern (Class XI & XII)",
                ZoologyTopics="Complete Syllabus - NEET Pattern (Class XI & XII)", IsFullSyllabus=true },

            new() { TestCode="FST-3", TestType="FST",   TestDate=new DateTime(2027,4,16,8,30,0,DateTimeKind.Utc),
                PhysicsTopics="Complete Syllabus - NEET Pattern (Class XI & XII)",
                ChemistryTopics="Complete Syllabus - NEET Pattern (Class XI & XII)",
                BotanyTopics="Complete Syllabus - NEET Pattern (Class XI & XII)",
                ZoologyTopics="Complete Syllabus - NEET Pattern (Class XI & XII)", IsFullSyllabus=true },

            new() { TestCode="AIATS-10", TestType="AIATS", TestDate=new DateTime(2027,4,18,8,30,0,DateTimeKind.Utc),
                PhysicsTopics="Complete Syllabus - NEET Pattern (Class XI & XII)",
                ChemistryTopics="Complete Syllabus - NEET Pattern (Class XI & XII)",
                BotanyTopics="Complete Syllabus - NEET Pattern (Class XI & XII)",
                ZoologyTopics="Complete Syllabus - NEET Pattern (Class XI & XII)", IsFullSyllabus=true },

            new() { TestCode="FST-4", TestType="FST",   TestDate=new DateTime(2027,4,23,8,30,0,DateTimeKind.Utc),
                PhysicsTopics="Complete Syllabus - NEET Pattern (Class XI & XII)",
                ChemistryTopics="Complete Syllabus - NEET Pattern (Class XI & XII)",
                BotanyTopics="Complete Syllabus - NEET Pattern (Class XI & XII)",
                ZoologyTopics="Complete Syllabus - NEET Pattern (Class XI & XII)", IsFullSyllabus=true },

            new() { TestCode="AIATS-11", TestType="AIATS", TestDate=new DateTime(2027,4,25,8,30,0,DateTimeKind.Utc),
                PhysicsTopics="Complete Syllabus - NEET Pattern (Class XI & XII)",
                ChemistryTopics="Complete Syllabus - NEET Pattern (Class XI & XII)",
                BotanyTopics="Complete Syllabus - NEET Pattern (Class XI & XII)",
                ZoologyTopics="Complete Syllabus - NEET Pattern (Class XI & XII)", IsFullSyllabus=true },
        };

        db.TestSchedules.AddRange(schedules);
        await db.SaveChangesAsync();
    }
}
