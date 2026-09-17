fetch('http://192.168.1.10:8000/api/students?page=1')
  .then(res => res.json())
  .then(json => {
    const rawData = json.data || [];
    try {
      const students = rawData.map((item) => ({
        id: item.id.toString(),
        code: item.student_code,
        name: `${item.first_name} ${item.last_name}`,
        type: item.category,
        schoolCollegeCompany: item.category === 'School' || item.category === 'College' 
          ? item.school_college_name 
          : item.company_name,
        detail: item.category === 'School' || item.category === 'College' 
          ? item.standard 
          : item.manager_name,
        mobile: item.mobile,
        package: item.package ? item.package.package_name : 'No Package',
        status: item.status || 'Active',
        enrollment_no: item.enrollment_no,
        common_ent_no: item.common_ent_no,
        certificate_status: item.certificate_status || 'Not Issued'
      }));
      console.log('Success!', students.length);
    } catch (e) {
      console.error('Error during map:', e.message);
    }
  })
  .catch(e => console.error('Fetch error:', e));
