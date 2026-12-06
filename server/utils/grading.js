/**
 * Grading & GPA/CGPA computation utilities.
 * Fixes the original PHP bugs:
 * - Zero division-by-zero errors when total credit hours is 0
 * - Consistent 4.0 grading scale with proper +/- grades
 * - Clear SGPA (semester) vs CGPA (cumulative) standing
 */

export function getGradeDetails(marks) {
  const numeric = Number(marks);
  if (Number.isNaN(numeric) || numeric < 0 || numeric > 100) {
    return { letter: 'N/A', gradePoint: 0, status: 'Invalid' };
  }

  if (numeric >= 90) return { letter: 'A', gradePoint: 4.0, status: 'Pass' };
  if (numeric >= 85) return { letter: 'A-', gradePoint: 3.7, status: 'Pass' };
  if (numeric >= 80) return { letter: 'B+', gradePoint: 3.3, status: 'Pass' };
  if (numeric >= 75) return { letter: 'B', gradePoint: 3.0, status: 'Pass' };
  if (numeric >= 70) return { letter: 'C+', gradePoint: 2.5, status: 'Pass' };
  if (numeric >= 65) return { letter: 'C', gradePoint: 2.0, status: 'Pass' };
  if (numeric >= 60) return { letter: 'D', gradePoint: 1.0, status: 'Retake' };
  return { letter: 'F', gradePoint: 0.0, status: 'Fail' };
}

export function getAcademicStanding(gpa) {
  if (gpa >= 3.5) return { label: 'Excellent', level: 'excellent' };
  if (gpa >= 3.0) return { label: 'Good', level: 'good' };
  if (gpa >= 2.5) return { label: 'Average', level: 'average' };
  return { label: 'Probation', level: 'probation' };
}

export function computeGpaSummary(results = []) {
  if (!Array.isArray(results) || results.length === 0) {
    return {
      courses: [],
      totalCourses: 0,
      totalCreditHours: 0,
      totalQualityPoints: 0,
      gpa: 0,
      standing: getAcademicStanding(0),
    };
  }

  let totalCreditHours = 0;
  let totalQualityPoints = 0;

  const courses = results.map((item) => {
    const ch = Number(item.creditHours) || 0;
    const { letter, gradePoint, status } = getGradeDetails(item.marks);
    const qualityPoints = Number((ch * gradePoint).toFixed(2));
    totalCreditHours += ch;
    totalQualityPoints += qualityPoints;

    return {
      _id: item._id,
      studentId: item.studentId,
      subjectName: item.subjectName,
      semester: item.semester,
      marks: item.marks,
      creditHours: ch,
      grade: letter,
      gradePoint,
      qualityPoints,
      status,
    };
  });

  const gpa =
    totalCreditHours > 0 ? Number((totalQualityPoints / totalCreditHours).toFixed(2)) : 0;

  return {
    courses,
    totalCourses: courses.length,
    totalCreditHours,
    totalQualityPoints: Number(totalQualityPoints.toFixed(2)),
    gpa,
    standing: getAcademicStanding(gpa),
  };
}
