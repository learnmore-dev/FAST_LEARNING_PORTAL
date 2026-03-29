import React, { useState, useEffect } from 'react';
import { Modal, Form, Table, Button } from 'react-bootstrap';
import { FaRupeeSign, FaSearch, FaInfoCircle } from 'react-icons/fa';

const courseFees = [
  { course: ".NET", original: "15k", offer: "12k" },
  { course: "Artificial Intelligence", original: "30K", offer: "25K" },
  { course: "Automation Anywhere", original: "15K", offer: "12K" },
  { course: "Amazon Web Services", original: "15K", offer: "13K" },
  { course: "Android", original: "14K", offer: "12K" },
  { course: "AngularJS (2,3,4,5,6,7,8,)", original: "15K", offer: "12K" },
  { course: "Apache Spark with Scala", original: "18K", offer: "15K" },
  { course: "Basic Computer", original: "10K", offer: "8K" },
  { course: "Blueprism", original: "15K", offer: "12K" },
  { course: "Block Chain", original: "25K", offer: "20K" },
  { course: "C C++", original: "8K", offer: "6K" },
  { course: "CCNA", original: "14K", offer: "12K" },
  { course: "CCNP", original: "14K", offer: "12K" },
  { course: "Cyber Security", original: "45K", offer: "40K" },
  { course: "Core Java", original: "8K", offer: "6K" },
  { course: "DataScience with Python", original: "18K", offer: "15K" },
  { course: "DataScience with R", original: "18K", offer: "15K" },
  { course: "DataScience with SAS", original: "18K", offer: "15K" },
  { course: "DataStage", original: "20K", offer: "18K" },
  { course: "DB2 DBA", original: "20K", offer: "18K" },
  { course: "Devops", original: "18K", offer: "15K" },
  { course: "Digital Marketing", original: "15K", offer: "12K" },
  { course: "Django", original: "15K", offer: "12K" },
  { course: "Drupal", original: "15K", offer: "12K" },
  { course: "Embedded Systems", original: "18K", offer: "15K" },
  { course: "Ethical Hacking", original: "18K", offer: "15k" },
  { course: "ETL Testing", original: "18K", offer: "15K" },
  { course: "Forms & Reports", original: "18K", offer: "15K" },
  { course: "Hadoop", original: "15K", offer: "12K" },
  { course: "Hadoop Admin", original: "18K", offer: "15K" },
  { course: "Hibernate", original: "8K", offer: "6K" },
  { course: "HTML & CSS", original: "8K", offer: "6K" },
  { course: "Hyperion Financial Management", original: "20K", offer: "18K" },
  { course: "Hyperion Planning", original: "20K", offer: "18K" },
  { course: "Informatica", original: "18K", offer: "15k" },
  { course: "Informatica Data Quality", original: "22K", offer: "18K" },
  { course: "Informatica MDM", original: "22K", offer: "18K" },
  { course: "Informix", original: "20K", offer: "18K" },
  { course: "iOS", original: "18K", offer: "15K" },
  { course: "IOT", original: "18K", offer: "15K" },
  { course: "J2EE", original: "8K", offer: "6K" },
  { course: "JAVA", original: "15K", offer: "12K" },
  { course: "JavaScript", original: "12K", offer: "10K" },
  { course: "Jmeter", original: "15K", offer: "12K" },
  { course: "JQuery", original: "15K", offer: "12K" },
  { course: "Linux", original: "15K", offer: "12K" },
  { course: "LoadRunner", original: "15K", offer: "12K" },
  { course: "Machine Learning using R", original: "18K", offer: "15K" },
  { course: "Mainframe Admin", original: "20K", offer: "18K" },
  { course: "Mainframe Developer", original: "20K", offer: "18K" },
  { course: "Manual Testing", original: "8K", offer: "6K" },
  { course: "MCSA", original: "18k", offer: "15K" },
  { course: "MCSE", original: "18k", offer: "15K" },
  { course: "MSBI", original: "18k", offer: "15K" },
  { course: "Microsoft Dynamics AX", original: "30K", offer: "25K" },
  { course: "Microsoft Dynamics CRM", original: "30K", offer: "25K" },
  { course: "Microsoft Excel Training", original: "8K", offer: "6K" },
  { course: "Microstrategy", original: "18K", offer: "15K" },
  { course: "Mobile Application Testing (APPIUM TOOL)", original: "18K", offer: "15K" },
  { course: "MongoDB", original: "18K", offer: "15K" },
  { course: "Machine Learning using python", original: "18K", offer: "15K" },
  { course: "MongoDB Admin", original: "18K", offer: "15K" },
  { course: "MVC", original: "12K", offer: "10K" },
  { course: "Node.js", original: "15K", offer: "12K" },
  { course: "OBIEE", original: "20K", offer: "18K" },
  { course: "Oracle ADF", original: "30K", offer: "25K" },
  { course: "Oracle Apps DBA", original: "30K", offer: "25K" },
  { course: "Oracle Apps Finance", original: "30K", offer: "25K" },
  { course: "Oracle Apps HRMS", original: "30K", offer: "25K" },
  { course: "Oracle Apps SCM", original: "30K", offer: "25K" },
  { course: "Oracle Apps Technical", original: "30K", offer: "25K" },
  { course: "Oracle DBA", original: "18K", offer: "15K" },
  { course: "Oracle(sql&plsql)", original: "12K", offer: "10K" },
  { course: "Power BI", original: "15K", offer: "12K" },
  { course: "Pyspark", original: "18K", offer: "15K" },
  { course: "Pentaho", original: "18K", offer: "15K" },
  { course: "PERL", original: "15K", offer: "12K" },
  { course: "PHP & MySQL", original: "12K", offer: "10K" },
  { course: "Photoshop", original: "15K", offer: "12K" },
  { course: "PLSQL", original: "8K", offer: "6K" },
  { course: "Power Apps", original: "18K", offer: "16K" },
  { course: "PostgreSQL", original: "20K", offer: "18K" },
  { course: "Primevera", original: "15K", offer: "12K" },
  { course: "Python", original: "15K", offer: "12K" },
  { course: "Qliksense", original: "18K", offer: "15K" },
  { course: "Qlikview", original: "18K", offer: "15K" },
  { course: "QTP", original: "15K", offer: "12K" },
  { course: "R Programming", original: "18K", offer: "15K" },
  { course: "RAC", original: "20K", offer: "18K" },
  { course: "React Js", original: "16K", offer: "14K" },
  { course: "Ruby Cucumber", original: "15K", offer: "13K" },
  { course: "Ruby on Rails", original: "15K", offer: "13K" },
  { course: "Salesforce Admin", original: "15K", offer: "13K" },
  { course: "Salesforce Developer", original: "15K", offer: "13K" },
  { course: "SAS", original: "18K", offer: "15K" },
  { course: "SCCM", original: "20K", offer: "18K" },
  { course: "Selenium With Python", original: "14K", offer: "12K" },
  { course: "Selenium with Java", original: "12K", offer: "10K" },
  { course: "SharePoint Developer", original: "18K", offer: "15K" },
  { course: "SharePoint Admin", original: "18K", offer: "15K" },
  { course: "Spoken English", original: "10k", offer: "8k" },
  { course: "software testing", original: "18K", offer: "15K" },
  { course: "SOA Admin", original: "20K", offer: "18K" },
  { course: "SoapUI", original: "18K", offer: "15K" },
  { course: "Spring Boot", original: "8K", offer: "6K" },
  { course: "Spring", original: "8K", offer: "6K" },
  { course: "SQL", original: "8K", offer: "6K" },
  { course: "SQL Server DBA", original: "18K", offer: "15K" },
  { course: "SQL Server Developer", original: "12K", offer: "10K" },
  { course: "Struts", original: "8K", offer: "6K" },
  { course: "Tableau", original: "15K", offer: "12K" },
  { course: "Teradata DBAdmin", original: "20K", offer: "18K" },
  { course: "Teradata Developer", original: "20K", offer: "18K" },
  { course: "Test Complete", original: "15K", offer: "13K" },
  { course: "Ui Path", original: "15K", offer: "12K" },
  { course: "UNIX", original: "8K", offer: "6K" },
  { course: "VBA Training", original: "15K", offer: "12K" },
  { course: "VMWare", original: "18K", offer: "15K" },
  { course: "Web designing", original: "18K", offer: "15K" },
  { course: "Web services", original: "8K", offer: "6K" },
  { course: "Weblogic Server", original: "20K", offer: "18K" },
  { course: "webMethods", original: "20K", offer: "18K" },
  { course: "Websphere", original: "20K", offer: "18K" },
  { course: "Websphere Message Broker", original: "22K", offer: "20K" },
  { course: "Websphere MQ Admin", original: "22K", offer: "20K" },
  { course: "Windows Azure", original: "18K", offer: "15K" },
  { course: "Windows PowerShell", original: "18K", offer: "15K" },
  { course: "Windows Server Administration", original: "18K", offer: "15K" },
  { course: "Workday", original: "30K", offer: "25K" },
  { course: "Wcf Wpf", original: "10K", offer: "8K" }
];

const CourseFeeModal = ({ show, onHide }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [filteredCourses, setFilteredCourses] = useState(courseFees);

  useEffect(() => {
    const filtered = courseFees.filter(course =>
      course.course.toLowerCase().includes(searchTerm.toLowerCase())
    );
    setFilteredCourses(filtered);
  }, [searchTerm]);

  return (
    <Modal show={show} onHide={onHide} size="xl" centered>
      <Modal.Header closeButton className="bg-primary text-white">
        <Modal.Title>
          <FaRupeeSign className="me-2" /> Course Fee Structure
        </Modal.Title>
      </Modal.Header>
      <Modal.Body>
        <div className="search-box mb-3">
          <FaSearch className="search-icon" />
          <Form.Control
            type="text"
            placeholder="Search for a course..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        
        <div className="table-responsive">
          <Table hover className="course-fee-table">
            <thead>
              <tr>
                <th>Course</th>
                <th>Original Price</th>
                <th>Offer Price</th>
              </tr>
            </thead>
            <tbody>
              {filteredCourses.map((course, index) => (
                <tr key={index}>
                  <td><strong>{course.course}</strong></td>
                  <td className="original-price">₹{course.original}</td>
                  <td className="offer-price">₹{course.offer}</td>
                </tr>
              ))}
            </tbody>
          </Table>
        </div>
        
        <div className="text-muted text-center mt-3">
          <small>
            <FaInfoCircle className="me-1" />
            Prices are subject to change. Contact counselor for more details.
          </small>
        </div>
      </Modal.Body>
      <Modal.Footer>
        <Button variant="secondary" onClick={onHide}>
          Close
        </Button>
      </Modal.Footer>
    </Modal>
  );
};

export default CourseFeeModal;